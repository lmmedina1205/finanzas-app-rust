use laravel::auth::Authenticated;
use laravel::inertia;
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::models::{Debt, DebtPayment, DebtPolicy, User};
use crate::money;

#[laravel::input]
#[validate(authenticated)]
pub struct DebtPaymentForm {
    #[validate(required.message("Escribe cuánto se abonó."))]
    amount: String,
}

pub async fn store(
    user: Authenticated<User>,
    debt: Debt,
    Valid(form): Valid<DebtPaymentForm>,
) -> laravel::Result<Redirect> {
    user.authorize(DebtPolicy::update, &debt).await?;

    let Some(amount_cents) = money::parse_positive_cents(&form.amount) else {
        invalid!(amount => "Escribe un valor mayor que cero.");
    };
    let paid = DebtPayment::query()
        .filter(DebtPayment::debt_id.eq(debt.id))
        .sum(DebtPayment::amount_cents)
        .await?
        .unwrap_or(0);
    if amount_cents > debt.amount_cents - paid {
        invalid!(amount => "Es más de lo que falta.");
    }

    create!(DebtPayment {
        debt_id: debt.id,
        amount_cents,
        paid_on: crate::clock::today(),
    })
    .await?;

    inertia::flash("toast", "Abono anotado.")?;

    Ok(Redirect::back())
}
