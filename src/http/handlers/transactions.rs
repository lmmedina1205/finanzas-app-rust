use laravel::auth::Authenticated;
use laravel::db::{self, Condition};
use laravel::http::Download;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::Span;
use laravel::time::civil::Date;
use laravel::validation::invalid;
use serde::{Deserialize, Serialize};

use crate::models::{
    Card, CardKind, Category, Currency, InstallmentPlan, Kind, Method, Transaction, TransactionPolicy, User,
};
use crate::money;
use crate::services::{bank_rates, exchange_rate};

#[laravel::input]
#[validate(authenticated)]
pub struct TransactionForm {
    kind: Kind,
    #[validate(required.message("Elige una categoría."))]
    category: String,
    #[validate(required.message("Escribe un monto."))]
    amount: String,
    /// Only expenses may be paid in dollars.
    currency: Option<Currency>,
    exchange_rate: Option<String>,
    #[validate(required.message("Escribe una descripción."), max_length(120))]
    description: String,
    #[validate(invalid = "Elige una fecha válida.")]
    occurred_on: Date,
    #[validate(invalid = "Elige una de tus tarjetas.")]
    card_id: Option<i64>,
    /// Interest-free monthly charges; only for credit card expenses.
    #[validate(between(1.0, 48.0).message("Elige entre 1 y 48 cuotas."), invalid = "Elige entre 1 y 48 cuotas.")]
    installments: Option<i32>,
    #[validate(invalid = "Elige una fecha válida.")]
    first_charge_on: Option<Date>,
    /// Must be stated for every deferred purchase.
    #[validate(invalid = "Indica si es con o sin intereses.")]
    interest: Option<Interest>,
    /// Effective annual rate as typed, such as `26,5`.
    annual_rate: Option<String>,
    #[validate(invalid = "Elige cómo cobra el banco.")]
    method: Option<Method>,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Interest {
    Free,
    Charged,
}

#[laravel::query]
#[derive(Serialize)]
pub struct Filters {
    kind: Option<Kind>,
    category: Option<String>,
    q: Option<String>,
    from: Option<Date>,
    to: Option<Date>,
}

impl Filters {
    fn condition(&self, user: &User) -> Condition {
        let mut condition = Transaction::owned_by(user);

        if let Some(kind) = self.kind {
            condition &= Transaction::kind.eq(kind);
        }
        if let Some(category) = &self.category {
            condition &= Transaction::category.eq(category.clone());
        }
        if let Some(text) = self.q.as_deref().filter(|text| !text.trim().is_empty()) {
            condition &= Transaction::description.contains(text.trim());
        }
        if let Some(from) = self.from {
            condition &= Transaction::purchased_on.ge(from);
        }
        if let Some(to) = self.to {
            condition &= Transaction::purchased_on.le(to);
        }

        condition
    }
}

pub async fn index(user: Authenticated<User>, Query(filters): Query<Filters>) -> laravel::Result<Page> {
    // A purchase in instalments appears once, through its first charge...
    let transactions = Transaction::query()
        .filter(
            filters.condition(&user)
                & (Transaction::installment_plan_id.is_null() | Transaction::installment_number.eq(1)),
        )
        .order_by(Transaction::purchased_on.desc())
        .order_by(Transaction::id.desc())
        .paginate(15)
        .await?
        .appends(&filters);

    let plans = InstallmentPlan::query()
        .filter(InstallmentPlan::user_id.eq(user.id))
        .get()
        .await?;

    Ok(inertia::render(
        "Transactions/Index",
        props! { transactions, filters, plans },
    ))
}

pub async fn store(user: Authenticated<User>, Valid(form): Valid<TransactionForm>) -> laravel::Result<Redirect> {
    ensure_category_matches(&user, &form).await?;
    let payment = payment(&form).await?;
    let card = card(&user, &form).await?;

    let installments = form.installments.unwrap_or(1);
    if installments > 1 {
        store_in_installments(&user, form, payment, card, installments).await?;
        inertia::flash("toast", "Compra a cuotas guardada. La ves en Presupuestos.")?;

        return Ok(Redirect::back());
    }

    create!(Transaction {
        user_id: user.id,
        kind: form.kind,
        category: form.category.clone(),
        amount_cents: payment.amount_cents,
        currency: payment.currency,
        usd_cents: payment.usd_cents,
        exchange_rate_cents: payment.exchange_rate_cents,
        description: form.description,
        occurred_on: form.occurred_on,
        purchased_on: Some(form.occurred_on),
        card_id: card.map(|card| card.id),
        installment_plan_id: None::<i64>,
        installment_number: None::<i32>,
    })
    .await?;

    inertia::flash("toast", "Movimiento guardado.")?;

    Ok(Redirect::back())
}

pub async fn update(
    user: Authenticated<User>,
    mut transaction: Transaction,
    Valid(form): Valid<TransactionForm>,
) -> laravel::Result<Redirect> {
    user.authorize(TransactionPolicy::update, &transaction).await?;

    if transaction.installment_plan_id.is_some() {
        invalid!(amount => "Las cuotas no se editan. Elimina la compra y regístrala de nuevo.");
    }
    if form.installments.unwrap_or(1) > 1 {
        invalid!(installments => "Para diferir a cuotas, registra la compra de nuevo.");
    }

    ensure_category_matches(&user, &form).await?;
    let payment = payment(&form).await?;
    let card_id = card(&user, &form).await?.map(|card| card.id);

    update!(transaction {
        kind: form.kind,
        category: form.category.clone(),
        amount_cents: payment.amount_cents,
        currency: payment.currency,
        usd_cents: payment.usd_cents,
        exchange_rate_cents: payment.exchange_rate_cents,
        description: form.description,
        occurred_on: form.occurred_on,
        purchased_on: Some(form.occurred_on),
        card_id,
    })
    .await?;

    inertia::flash("toast", "Movimiento actualizado.")?;

    Ok(Redirect::back())
}

pub async fn destroy(user: Authenticated<User>, transaction: Transaction) -> laravel::Result<Redirect> {
    user.authorize(TransactionPolicy::delete, &transaction).await?;

    if transaction.installment_plan_id.is_some() {
        laravel::abort!(409, "Elimina la compra a cuotas completa desde Presupuestos.");
    }

    transaction.delete().await?;

    inertia::flash("toast", "Movimiento eliminado.")?;

    Ok(Redirect::back())
}

async fn ensure_category_matches(user: &User, form: &TransactionForm) -> laravel::Result<()> {
    if !Category::accepts(user, &form.category, form.kind).await? {
        invalid!(category => "La categoría no corresponde al tipo de movimiento.");
    }

    Ok(())
}

async fn store_in_installments(
    user: &User,
    form: TransactionForm,
    payment: Payment,
    card: Option<Card>,
    installments: i32,
) -> laravel::Result<()> {
    let Some(card) = card.filter(|card| card.kind == CardKind::Credit) else {
        invalid!(installments => "Solo puedes diferir a cuotas con una tarjeta de crédito.");
    };
    if payment.currency != Currency::Cop {
        invalid!(installments => "Las cuotas sin interés solo se registran en pesos.");
    }
    if payment.amount_cents < i64::from(installments) {
        invalid!(amount => "El valor es muy pequeño para tantas cuotas.");
    }

    // Each instalment lands on a statement of the card; cards without a cycle use the chosen date...
    let first_charge_on = match card.statement_for(form.occurred_on) {
        Some(statement) => statement.cutoff_on,
        None => form.first_charge_on.unwrap_or(form.occurred_on),
    };
    if first_charge_on < form.occurred_on {
        invalid!(first_charge_on => "La primera cuota no puede ser antes de la compra.");
    }

    let interest = interest(&form, &card, installments).await?;
    let charges = money::schedule(payment.amount_cents, installments, interest);

    db::transaction(async |_| {
        let plan = create!(InstallmentPlan {
            user_id: user.id,
            card_id: Some(card.id),
            category: form.category.clone(),
            description: form.description.clone(),
            total_cents: payment.amount_cents,
            installments,
            first_charge_on,
            annual_rate_bp: interest.map(|(rate, _)| rate),
            method: interest.map(|(_, method)| method),
        })
        .await?;

        for (number, charge) in (1..).zip(&charges) {
            // Counted from the first date, so a charge on the 31st doesn't drift after February...
            let month = first_charge_on.checked_add(Span::new().months(number - 1))?;
            let occurred_on = card
                .statement_for(month.first_of_month())
                .map_or(month, |statement| statement.cutoff_on);

            create!(Transaction {
                user_id: user.id,
                kind: Kind::Expense,
                category: form.category.clone(),
                amount_cents: charge.amount_cents,
                interest_cents: charge.interest_cents,
                currency: Currency::Cop,
                usd_cents: None::<i64>,
                exchange_rate_cents: None::<i64>,
                description: form.description.clone(),
                occurred_on,
                purchased_on: Some(form.occurred_on),
                card_id: Some(card.id),
                installment_plan_id: Some(plan.id),
                installment_number: Some(number),
            })
            .await?;
        }

        Ok(())
    })
    .await
}

/// The annual rate and method of a deferred purchase, or `None` when interest-free.
async fn interest(form: &TransactionForm, card: &Card, installments: i32) -> laravel::Result<Option<(i64, Method)>> {
    match form.interest {
        None => invalid!(interest => "Indica si es con o sin intereses."),
        Some(Interest::Free) => Ok(None),
        Some(Interest::Charged) => {
            // A blank rate means the bank's published average...
            let rate = match (form.annual_rate.as_deref(), card.bank) {
                (Some(typed), _) => money::parse_positive_cents(typed),
                (None, Some(bank)) => bank_rates::for_purchase(bank, installments).await,
                (None, None) => None,
            };
            let Some(rate) = rate.filter(|rate| *rate <= 10_000) else {
                invalid!(annual_rate => "Escribe la tasa efectiva anual, por ejemplo 26,5.");
            };
            let Some(method) = form.method else {
                invalid!(method => "Elige cómo cobra el banco.");
            };

            Ok(Some((rate, method)))
        }
    }
}

/// The chosen card, which must be the user's own. Income never goes on a card.
async fn card(user: &User, form: &TransactionForm) -> laravel::Result<Option<Card>> {
    let Some(id) = form.card_id.filter(|_| form.kind == Kind::Expense) else {
        return Ok(None);
    };

    let Some(card) = Card::owned_by(user).await?.into_iter().find(|card| card.id == id) else {
        invalid!(card_id => "Elige una de tus tarjetas.");
    };

    Ok(Some(card))
}

struct Payment {
    amount_cents: i64,
    currency: Currency,
    usd_cents: Option<i64>,
    exchange_rate_cents: Option<i64>,
}

async fn payment(form: &TransactionForm) -> laravel::Result<Payment> {
    let Some(amount) = money::parse_positive_cents(&form.amount) else {
        invalid!(amount => "Escribe un valor mayor que cero, por ejemplo 50.000.");
    };

    let currency = match (form.kind, form.currency) {
        (Kind::Income, _) => Currency::Cop,
        (Kind::Expense, Some(currency)) => currency,
        (Kind::Expense, None) => invalid!(currency => "Indica si pagaste en pesos o en dólares."),
    };

    if currency == Currency::Cop {
        return Ok(Payment {
            amount_cents: amount,
            currency,
            usd_cents: None,
            exchange_rate_cents: None,
        });
    }

    // A blank rate means the official TRM of the purchase date...
    let rate = match form.exchange_rate.as_deref() {
        Some(typed) => money::parse_positive_cents(typed),
        None => exchange_rate::on(form.occurred_on).await.map(|trm| trm.rate_cents),
    };
    let Some(rate) = rate else {
        invalid!(exchange_rate => "Escribe cuántos pesos costó cada dólar.");
    };
    let Some(amount_cents) = money::usd_to_cop(amount, rate) else {
        invalid!(amount => "El valor convertido a pesos está fuera de rango.");
    };

    Ok(Payment {
        amount_cents,
        currency,
        usd_cents: Some(amount),
        exchange_rate_cents: Some(rate),
    })
}

/// Every charge that matches the filters, ready for a spreadsheet.
pub async fn export(user: Authenticated<User>, Query(filters): Query<Filters>) -> laravel::Result<Download> {
    let transactions = Transaction::query()
        .filter(filters.condition(&user))
        .order_by(Transaction::occurred_on.desc())
        .order_by(Transaction::id.desc())
        .get()
        .await?;

    let mut csv = String::from("fecha,tipo,categoria,descripcion,monto\n");
    for transaction in transactions {
        let kind = if transaction.kind == Kind::Income {
            "ingreso"
        } else {
            "gasto"
        };

        csv.push_str(&format!(
            "{},{},{},{},{}\n",
            transaction.occurred_on,
            kind,
            csv_field(&transaction.category),
            csv_field(&transaction.description),
            transaction.amount_cents as f64 / 100.0,
        ));
    }

    Ok(Download::new("movimientos.csv", csv))
}

/// Quotes a value and neutralises formulas, since spreadsheets run text that starts with `=`.
fn csv_field(value: &str) -> String {
    let safe = if value.starts_with(['=', '+', '-', '@']) {
        format!("'{value}")
    } else {
        value.to_string()
    };

    format!("\"{}\"", safe.replace('"', "\"\""))
}
