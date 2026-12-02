use laravel::auth::Authenticated;
use laravel::inertia;
use laravel::model::create;
use laravel::prelude::*;
use laravel::time::civil::Date;
use laravel::validation::invalid;

use crate::models::{Card, CardKind, CardPayment, CardPaymentPolicy, CardPolicy, Source, User};
use crate::money;
use crate::statements;

#[laravel::input]
#[validate(authenticated)]
pub struct CardPaymentForm {
    #[validate(required.message("Escribe cuánto pagaste."))]
    amount: String,
    #[validate(invalid = "Elige una fecha válida.")]
    paid_on: Date,
    /// `external`, `cash`, or the id of one of the user's debit cards.
    #[validate(required.message("Indica con qué pagaste."))]
    source: String,
}

pub async fn store(
    user: Authenticated<User>,
    card: Card,
    Valid(form): Valid<CardPaymentForm>,
) -> laravel::Result<Redirect> {
    user.authorize(CardPolicy::update, &card).await?;
    if card.kind != CardKind::Credit {
        invalid!(amount => "Solo las tarjetas de crédito reciben pagos.");
    }

    let Some(amount_cents) = money::parse_positive_cents(&form.amount) else {
        invalid!(amount => "Escribe un valor mayor que cero.");
    };
    if form.paid_on > laravel::time::today() {
        invalid!(paid_on => "Registra el pago cuando ya lo hayas hecho.");
    }

    let cards = Card::owned_by(&user).await?;
    let owed = statements::funds(&user, std::slice::from_ref(&card)).await?;
    if amount_cents > owed.iter().map(|funds| funds.owed_cents).sum::<i64>() {
        invalid!(amount => "Es más de lo que debes en esta tarjeta.");
    }

    let (source, source_card_id) = match form.source.as_str() {
        "external" => (Source::External, None),
        "cash" => (Source::Cash, None),
        id => {
            let debit = cards
                .iter()
                .find(|card| card.kind == CardKind::Debit && id.parse() == Ok(card.id));
            let Some(debit) = debit else {
                invalid!(source => "Elige una de tus tarjetas débito.");
            };

            (Source::Debit, Some(debit.id))
        }
    };

    create!(CardPayment {
        user_id: user.id,
        card_id: card.id,
        source,
        source_card_id,
        amount_cents,
        paid_on: form.paid_on,
    })
    .await?;

    inertia::flash("toast", "Pago registrado. Tu cupo ya se actualizó.")?;

    Ok(Redirect::back())
}

pub async fn destroy(user: Authenticated<User>, card_payment: CardPayment) -> laravel::Result<Redirect> {
    user.authorize(CardPaymentPolicy::delete, &card_payment).await?;

    card_payment.delete().await?;

    inertia::flash("toast", "Pago eliminado.")?;

    Ok(Redirect::back())
}
