use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::civil::Date;
use laravel::validation::invalid;

use crate::models::{Card, Category, Kind, Recurring, RecurringPolicy, User};
use crate::money;

#[laravel::input]
#[validate(authenticated)]
pub struct RecurringForm {
    kind: Kind,
    #[validate(required.message("Elige una categoría."))]
    category: String,
    #[validate(required.message("Escribe una descripción."), max_length(120))]
    description: String,
    #[validate(required.message("Escribe un monto."))]
    amount: String,
    #[validate(invalid = "Elige una de tus tarjetas.")]
    card_id: Option<i64>,
    #[validate(invalid = "Elige la próxima fecha.")]
    next_on: Date,
}

struct Checked {
    amount_cents: i64,
    card_id: Option<i64>,
}

async fn check(user: &User, form: &RecurringForm) -> laravel::Result<Checked> {
    let Some(amount_cents) = money::parse_positive_cents(&form.amount) else {
        invalid!(amount => "Escribe un valor mayor que cero.");
    };
    if !Category::accepts(user, &form.category, form.kind).await? {
        invalid!(category => "La categoría no corresponde al tipo de movimiento.");
    }
    // A past date would record months that may already be in the app...
    if form.next_on < crate::clock::today() {
        invalid!(next_on => "La próxima fecha no puede ser anterior a hoy.");
    }

    let card_id = form.card_id.filter(|_| form.kind == Kind::Expense);
    if let Some(id) = card_id
        && !Card::owned_by(user).await?.iter().any(|card| card.id == id)
    {
        invalid!(card_id => "Elige una de tus tarjetas.");
    }

    Ok(Checked { amount_cents, card_id })
}

pub async fn index(user: Authenticated<User>) -> laravel::Result<Page> {
    let recurrings = Recurring::query()
        .filter(Recurring::user_id.eq(user.id))
        .order_by(Recurring::next_on.asc())
        .order_by(Recurring::id.asc())
        .get()
        .await?;

    Ok(inertia::render("Recurring/Index", props! { recurrings }))
}

pub async fn store(user: Authenticated<User>, Valid(form): Valid<RecurringForm>) -> laravel::Result<Redirect> {
    let checked = check(&user, &form).await?;

    create!(Recurring {
        user_id: user.id,
        kind: form.kind,
        category: form.category,
        description: form.description,
        amount_cents: checked.amount_cents,
        card_id: checked.card_id,
        day: i32::from(form.next_on.day()),
        next_on: form.next_on,
    })
    .await?;

    // One dated today is recorded right away by the redirect that follows...
    inertia::flash("toast", "Movimiento fijo guardado.")?;

    Ok(Redirect::back())
}

pub async fn update(
    user: Authenticated<User>,
    mut recurring: Recurring,
    Valid(form): Valid<RecurringForm>,
) -> laravel::Result<Redirect> {
    user.authorize(RecurringPolicy::update, &recurring).await?;
    let checked = check(&user, &form).await?;
    // Keeping the same date keeps the original day, even after a short month moved it.
    let day = if form.next_on == recurring.next_on {
        recurring.day
    } else {
        i32::from(form.next_on.day())
    };

    update!(recurring {
        kind: form.kind,
        category: form.category,
        description: form.description,
        amount_cents: checked.amount_cents,
        card_id: checked.card_id,
        day,
        next_on: form.next_on,
    })
    .await?;

    inertia::flash("toast", "Movimiento fijo actualizado.")?;

    Ok(Redirect::back())
}

pub async fn destroy(user: Authenticated<User>, recurring: Recurring) -> laravel::Result<Redirect> {
    user.authorize(RecurringPolicy::delete, &recurring).await?;

    recurring.delete().await?;

    inertia::flash("toast", "Ya no se repetirá. Lo registrado se conserva.")?;

    Ok(Redirect::back())
}
