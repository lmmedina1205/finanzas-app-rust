//! What each credit card still owes, by when, and how much of each card is in use.

use laravel::time::civil::Date;
use serde::Serialize;

use crate::models::{Bank, Card, CardKind, CardPayment, CardTopUp, Franchise, Transaction, User};

#[derive(Serialize)]
pub struct Payment {
    card_id: i64,
    last_four: String,
    name: Option<String>,
    bank: Option<Bank>,
    franchise: Franchise,
    pub cutoff_on: Date,
    due_on: Date,
    /// Still unpaid.
    pub total_cents: i64,
}

#[derive(Serialize)]
pub struct Funds {
    card_id: i64,
    pub kind: CardKind,
    last_four: String,
    name: Option<String>,
    bank: Option<Bank>,
    franchise: Franchise,
    /// The amount registered on the card plus its top-ups, before any purchase.
    starting_cents: i64,
    /// Unpaid capital, instalments not yet billed included; interest doesn't use the limit.
    used_cents: i64,
    pub remaining_cents: i64,
    /// Everything left to pay on a credit card, interest included.
    pub owed_cents: i64,
}

/// A purchase or instalment and what is left of it after the card's payments.
struct Charge {
    billed_on: Date,
    owed_cents: i64,
    capital_cents: i64,
}

/// The next three statements per card with something left to pay, soonest first.
pub async fn upcoming(user: &User, cards: &[Card]) -> laravel::Result<Vec<Payment>> {
    let payments = CardPayment::owned_by(user).await?;
    let mut upcoming = Vec::new();

    for card in cards {
        let mut statements: Vec<Payment> = Vec::new();

        for charge in charges(user, card, &payments).await? {
            let Some(statement) = card.statement_for(charge.billed_on) else {
                continue;
            };
            if charge.owed_cents == 0 {
                continue;
            }

            match statements.iter_mut().find(|row| row.cutoff_on == statement.cutoff_on) {
                Some(row) => row.total_cents += charge.owed_cents,
                None => statements.push(Payment {
                    card_id: card.id,
                    last_four: card.last_four.clone(),
                    name: card.name.clone(),
                    bank: card.bank,
                    franchise: card.franchise,
                    cutoff_on: statement.cutoff_on,
                    due_on: statement.due_on,
                    total_cents: charge.owed_cents,
                }),
            }
        }

        upcoming.extend(statements.into_iter().take(3));
    }

    upcoming.sort_by_key(|row| row.due_on);

    Ok(upcoming)
}

pub async fn funds(user: &User, cards: &[Card]) -> laravel::Result<Vec<Funds>> {
    let payments = CardPayment::owned_by(user).await?;
    let top_ups = CardTopUp::owned_by(user).await?;
    let mut funds = Vec::new();

    for card in cards {
        let charges = charges(user, card, &payments).await?;
        // A debit card also goes down by the card payments made with it...
        let paid_from_it: i64 = payments
            .iter()
            .filter(|payment| payment.source_card_id == Some(card.id))
            .map(|payment| payment.amount_cents)
            .sum();
        let used_cents = charges.iter().map(|charge| charge.capital_cents).sum::<i64>() + paid_from_it;
        let starting_cents = card.available_cents
            + top_ups
                .iter()
                .filter(|top_up| top_up.card_id == card.id)
                .map(|top_up| top_up.amount_cents)
                .sum::<i64>();
        let owed_cents = match card.kind {
            CardKind::Credit => charges.iter().map(|charge| charge.owed_cents).sum(),
            CardKind::Debit => 0,
        };

        funds.push(Funds {
            card_id: card.id,
            kind: card.kind,
            last_four: card.last_four.clone(),
            name: card.name.clone(),
            bank: card.bank,
            franchise: card.franchise,
            starting_cents,
            used_cents,
            remaining_cents: starting_cents - used_cents,
            owed_cents,
        });
    }

    Ok(funds)
}

/// The card's charges, oldest first, with payments applied in that order and to interest before capital.
async fn charges(user: &User, card: &Card, payments: &[CardPayment]) -> laravel::Result<Vec<Charge>> {
    let mut unapplied: i64 = payments
        .iter()
        .filter(|payment| payment.card_id == card.id)
        .map(|payment| payment.amount_cents)
        .sum();

    let purchases = Transaction::query()
        .filter(Transaction::owned_by(user) & Transaction::card_id.eq(card.id))
        .order_by(Transaction::occurred_on.asc())
        .order_by(Transaction::id.asc())
        .get()
        .await?;

    Ok(purchases
        .into_iter()
        .map(|purchase| {
            let paid = unapplied.min(purchase.amount_cents);
            unapplied -= paid;
            let paid_capital = paid - paid.min(purchase.interest_cents);

            Charge {
                billed_on: purchase.occurred_on,
                owed_cents: purchase.amount_cents - paid,
                capital_cents: purchase.amount_cents - purchase.interest_cents - paid_capital,
            }
        })
        .collect())
}
