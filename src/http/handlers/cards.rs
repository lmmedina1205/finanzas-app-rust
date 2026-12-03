use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::civil::{Date, date};
use laravel::validation::invalid;

use crate::models::{
    Bank, Card, CardKind, CardPayment, CardPolicy, CardTopUp, Franchise, Recurring, Transaction, User,
};
use crate::money;
use crate::statements;

#[laravel::input]
#[validate(authenticated)]
pub struct CardForm {
    #[validate(max_length(40).message("Usa máximo 40 caracteres."))]
    name: Option<String>,
    #[validate(invalid = "Elige débito o crédito.")]
    kind: CardKind,
    #[validate(invalid = "Elige la franquicia.")]
    franchise: Franchise,
    #[validate(
        required.message("Escribe los últimos 4 dígitos."),
        regex(r"\A[0-9]{4}\z").message("Deben ser exactamente 4 dígitos."),
    )]
    last_four: String,
    #[validate(required.message("Escribe el monto disponible."))]
    available: String,
    #[validate(between(1.0, 12.0).message("Elige el mes."), invalid = "Elige el mes.")]
    expiry_month: i8,
    #[validate(between(2000.0, 2100.0).message("Elige el año."), invalid = "Elige el año.")]
    expiry_year: i16,
    #[validate(invalid = "Elige una fecha válida.")]
    fee_ends_on: Option<Date>,
    #[validate(invalid = "Elige el banco.")]
    bank: Bank,
    /// Billing cycle, only for credit cards.
    #[validate(invalid = "Elige el día de corte.")]
    cutoff_day: Option<i32>,
    #[validate(between(1.0, 31.0).message("Escribe un día entre 1 y 31."), invalid = "Escribe un día entre 1 y 31.")]
    payment_day: Option<i32>,
}

impl CardForm {
    fn available_cents(&self) -> laravel::Result<i64> {
        let Some(cents) = money::parse_cents(&self.available) else {
            invalid!(available => "Escribe un valor válido, por ejemplo 1.500.000.");
        };

        Ok(cents)
    }

    fn billing_cycle(&self) -> laravel::Result<(Option<i32>, Option<i32>)> {
        if self.kind == CardKind::Debit {
            return Ok((None, None));
        }
        let Some(cutoff @ (15 | 30)) = self.cutoff_day else {
            invalid!(cutoff_day => "Elige si el corte es el 15 o el 30.");
        };
        let Some(payment) = self.payment_day else {
            invalid!(payment_day => "Escribe el día máximo de pago.");
        };

        Ok((Some(cutoff), Some(payment)))
    }

    fn expires_on(&self) -> Date {
        date(self.expiry_year, self.expiry_month, 1).last_of_month()
    }
}

pub async fn index(user: Authenticated<User>) -> laravel::Result<Page> {
    let cards = Card::query()
        .filter(Card::user_id.eq(user.id))
        .order_by(Card::id.asc())
        .get()
        .await?;

    let payments = statements::upcoming(&user, &cards).await?;

    let funds = statements::funds(&user, &cards).await?;

    let history = CardPayment::owned_by(&user).await?;
    let top_ups = CardTopUp::owned_by(&user).await?;

    Ok(inertia::render(
        "Cards/Index",
        props! { cards, payments, funds, history, topUps => top_ups },
    ))
}

pub async fn store(user: Authenticated<User>, Valid(form): Valid<CardForm>) -> laravel::Result<Redirect> {
    let available_cents = form.available_cents()?;
    let expires_on = form.expires_on();
    let (cutoff_day, payment_day) = form.billing_cycle()?;

    create!(Card {
        user_id: user.id,
        kind: form.kind,
        franchise: form.franchise,
        last_four: form.last_four,
        available_cents,
        expires_on,
        fee_ends_on: form.fee_ends_on,
        bank: Some(form.bank),
        cutoff_day,
        payment_day,
        name: form.name,
    })
    .await?;

    inertia::flash("toast", "Tarjeta guardada.")?;

    Ok(Redirect::back())
}

pub async fn update(
    user: Authenticated<User>,
    mut card: Card,
    Valid(form): Valid<CardForm>,
) -> laravel::Result<Redirect> {
    user.authorize(CardPolicy::update, &card).await?;

    let available_cents = form.available_cents()?;
    let expires_on = form.expires_on();
    let (cutoff_day, payment_day) = form.billing_cycle()?;

    update!(card {
        kind: form.kind,
        franchise: form.franchise,
        last_four: form.last_four,
        available_cents,
        expires_on,
        fee_ends_on: form.fee_ends_on,
        bank: Some(form.bank),
        cutoff_day,
        payment_day,
        name: form.name,
    })
    .await?;

    inertia::flash("toast", "Tarjeta actualizada.")?;

    Ok(Redirect::back())
}

pub async fn destroy(user: Authenticated<User>, card: Card) -> laravel::Result<Redirect> {
    user.authorize(CardPolicy::delete, &card).await?;

    // Deleting a card with history would turn its purchases into cash spending...
    let has_history = Transaction::query()
        .filter(Transaction::card_id.eq(card.id))
        .exists()
        .await?
        || CardPayment::query()
            .filter(CardPayment::card_id.eq(card.id) | CardPayment::source_card_id.eq(card.id))
            .exists()
            .await?
        || Recurring::query()
            .filter(Recurring::card_id.eq(card.id))
            .exists()
            .await?
        || CardTopUp::query()
            .filter(CardTopUp::card_id.eq(card.id))
            .exists()
            .await?;
    if has_history {
        inertia::flash(
            "toast",
            "No se puede eliminar: la tarjeta tiene compras, pagos, recargas o movimientos fijos.",
        )?;

        return Ok(Redirect::back());
    }

    card.delete().await?;

    inertia::flash("toast", "Tarjeta eliminada.")?;

    Ok(Redirect::back())
}
