use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;
use laravel::time::civil::Date;
use laravel::validation::invalid;
use serde::Serialize;

use crate::models::{Debt, DebtPayment, DebtPolicy, Direction, User};
use crate::money;

#[laravel::input]
#[validate(authenticated)]
pub struct DebtForm {
    #[validate(invalid = "Indica quién debe.")]
    direction: Direction,
    #[validate(required.message("Escribe el nombre de la persona."), max_length(60))]
    person: String,
    #[validate(max_length(120))]
    concept: Option<String>,
    #[validate(required.message("Escribe el valor."))]
    amount: String,
    #[validate(invalid = "Elige una fecha válida.")]
    borrowed_on: Date,
    #[validate(invalid = "Elige una fecha válida.")]
    due_on: Option<Date>,
}

#[derive(Serialize)]
struct Entry {
    #[serde(flatten)]
    debt: Debt,
    payments: Vec<DebtPayment>,
    remaining_cents: i64,
}

pub async fn index(user: Authenticated<User>) -> laravel::Result<Page> {
    let mut debts = Vec::new();

    for debt in Debt::query()
        .filter(Debt::user_id.eq(user.id))
        .order_by(Debt::borrowed_on.desc())
        .order_by(Debt::id.desc())
        .get()
        .await?
    {
        let payments = DebtPayment::query()
            .filter(DebtPayment::debt_id.eq(debt.id))
            .order_by(DebtPayment::paid_on.desc())
            .order_by(DebtPayment::id.desc())
            .get()
            .await?;
        let paid: i64 = payments.iter().map(|payment| payment.amount_cents).sum();

        debts.push(Entry {
            remaining_cents: debt.amount_cents - paid,
            debt,
            payments,
        });
    }

    Ok(inertia::render("Debts/Index", props! { debts }))
}

pub async fn store(user: Authenticated<User>, Valid(form): Valid<DebtForm>) -> laravel::Result<Redirect> {
    let Some(amount_cents) = money::parse_positive_cents(&form.amount) else {
        invalid!(amount => "Escribe un valor mayor que cero.");
    };

    create!(Debt {
        user_id: user.id,
        direction: form.direction,
        person: form.person,
        concept: form.concept,
        amount_cents,
        borrowed_on: form.borrowed_on,
        due_on: form.due_on,
    })
    .await?;

    inertia::flash("toast", "Deuda anotada.")?;

    Ok(Redirect::back())
}

pub async fn destroy(user: Authenticated<User>, debt: Debt) -> laravel::Result<Redirect> {
    user.authorize(DebtPolicy::delete, &debt).await?;

    debt.delete().await?;

    inertia::flash("toast", "Deuda eliminada.")?;

    Ok(Redirect::back())
}
