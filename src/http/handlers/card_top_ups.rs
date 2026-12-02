use laravel::auth::Authenticated;
use laravel::inertia;
use laravel::model::create;
use laravel::prelude::*;
use laravel::time::civil::Date;
use laravel::validation::invalid;

use crate::models::{Card, CardKind, CardPolicy, CardTopUp, CardTopUpPolicy, Source, User};
use crate::money;

#[laravel::input]
#[validate(authenticated)]
pub struct CardTopUpForm {
    #[validate(required.message("Escribe cuánto recargaste."))]
    amount: String,
    #[validate(invalid = "Elige una fecha válida.")]
    topped_up_on: Date,
    #[validate(invalid = "Indica de dónde salió la plata.")]
    source: Source,
}

pub async fn store(
    user: Authenticated<User>,
    card: Card,
    Valid(form): Valid<CardTopUpForm>,
) -> laravel::Result<Redirect> {
    user.authorize(CardPolicy::update, &card).await?;
    if card.kind != CardKind::Debit {
        invalid!(amount => "Solo las tarjetas débito o recargables reciben recargas.");
    }
    if form.source == Source::Debit {
        invalid!(source => "Indica de dónde salió la plata.");
    }
    let Some(amount_cents) = money::parse_positive_cents(&form.amount) else {
        invalid!(amount => "Escribe un valor mayor que cero.");
    };
    if form.topped_up_on > laravel::time::today() {
        invalid!(topped_up_on => "Registra la recarga cuando ya la hayas hecho.");
    }

    create!(CardTopUp {
        user_id: user.id,
        card_id: card.id,
        source: form.source,
        amount_cents,
        topped_up_on: form.topped_up_on,
    })
    .await?;

    inertia::flash("toast", "Recarga registrada.")?;

    Ok(Redirect::back())
}

pub async fn destroy(user: Authenticated<User>, card_top_up: CardTopUp) -> laravel::Result<Redirect> {
    user.authorize(CardTopUpPolicy::delete, &card_top_up).await?;

    card_top_up.delete().await?;

    inertia::flash("toast", "Recarga eliminada.")?;

    Ok(Redirect::back())
}
