use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::civil::Date;
use laravel::validation::invalid;

use crate::models::{Goal, GoalPolicy, User};
use crate::money;

#[laravel::input]
#[validate(authenticated)]
pub struct GoalForm {
    #[validate(required.message("Ponle un nombre al objetivo."), max_length(80))]
    name: String,
    #[validate(required.message("Escribe cuánto quieres reunir."))]
    target: String,
    saved: Option<String>,
    #[validate(invalid = "Elige la fecha en que quieres lograrlo.")]
    target_date: Date,
}

impl GoalForm {
    /// The target and what is already saved, in cents.
    fn amounts(&self) -> laravel::Result<(i64, i64)> {
        let Some(target) = money::parse_positive_cents(&self.target) else {
            invalid!(target => "Escribe un valor mayor que cero, por ejemplo 5.000.000.");
        };
        let Some(saved) = money::parse_cents(self.saved.as_deref().unwrap_or("0")) else {
            invalid!(saved => "Escribe un valor válido, por ejemplo 200.000.");
        };

        Ok((target, saved))
    }
}

pub async fn index(user: Authenticated<User>) -> laravel::Result<Page> {
    let goals = Goal::query()
        .filter(Goal::user_id.eq(user.id))
        .order_by(Goal::target_date.asc())
        .order_by(Goal::id.asc())
        .get()
        .await?;

    Ok(inertia::render("Goals/Index", props! { goals }))
}

pub async fn store(user: Authenticated<User>, Valid(form): Valid<GoalForm>) -> laravel::Result<Redirect> {
    let (target_cents, saved_cents) = form.amounts()?;

    create!(Goal {
        user_id: user.id,
        name: form.name,
        target_cents,
        saved_cents,
        target_date: form.target_date,
    })
    .await?;

    inertia::flash("toast", "Objetivo creado.")?;

    Ok(Redirect::back())
}

pub async fn update(
    user: Authenticated<User>,
    mut goal: Goal,
    Valid(form): Valid<GoalForm>,
) -> laravel::Result<Redirect> {
    user.authorize(GoalPolicy::update, &goal).await?;

    let (target_cents, saved_cents) = form.amounts()?;

    update!(goal {
        name: form.name,
        target_cents,
        saved_cents,
        target_date: form.target_date,
    })
    .await?;

    inertia::flash("toast", "Objetivo actualizado.")?;

    Ok(Redirect::back())
}

pub async fn destroy(user: Authenticated<User>, goal: Goal) -> laravel::Result<Redirect> {
    user.authorize(GoalPolicy::delete, &goal).await?;

    goal.delete().await?;

    inertia::flash("toast", "Objetivo eliminado.")?;

    Ok(Redirect::back())
}
