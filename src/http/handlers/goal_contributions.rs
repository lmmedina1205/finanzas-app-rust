use laravel::auth::Authenticated;
use laravel::inertia;
use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::models::{Goal, GoalPolicy, User};
use crate::money;

#[laravel::input]
#[validate(authenticated)]
pub struct Contribution {
    #[validate(required.message("Escribe cuánto vas a abonar."))]
    amount: String,
}

pub async fn store(
    user: Authenticated<User>,
    mut goal: Goal,
    Valid(form): Valid<Contribution>,
) -> laravel::Result<Redirect> {
    user.authorize(GoalPolicy::update, &goal).await?;

    let Some(amount) = money::parse_positive_cents(&form.amount) else {
        invalid!(amount => "Escribe un valor mayor que cero.");
    };
    let saved_cents = goal.saved_cents.saturating_add(amount);

    update!(goal { saved_cents }).await?;

    inertia::flash("toast", "Abono registrado.")?;

    Ok(Redirect::back())
}
