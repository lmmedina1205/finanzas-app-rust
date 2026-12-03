use laravel::prelude::*;
use laravel::time::civil::Date;
use serde::Serialize;

use crate::models::{Bank, Method, Statement, billing_statement};
use crate::money;
use crate::services::bank_rates;

/// What a purchase would look like, computed by the same code that saves it.
#[laravel::query]
pub struct Purchase {
    purchased_on: Option<Date>,
    cutoff_day: Option<i32>,
    payment_day: Option<i32>,
    bank: Option<Bank>,
    amount: Option<String>,
    installments: Option<i32>,
    charged: Option<bool>,
    annual_rate: Option<String>,
    method: Option<Method>,
}

#[derive(Serialize)]
pub struct Preview {
    statement: Option<Statement>,
    first_cents: Option<i64>,
    last_cents: Option<i64>,
    interest_cents: Option<i64>,
    /// The bank's published average for this term, used when no rate is typed.
    average_bp: Option<i64>,
}

pub async fn show(Query(purchase): Query<Purchase>) -> Json<Preview> {
    let statement = purchase.cutoff_day.zip(purchase.payment_day).map(|(cutoff, payment)| {
        billing_statement(
            cutoff,
            payment,
            purchase.purchased_on.unwrap_or_else(crate::clock::today),
        )
    });
    let installments = purchase.installments.filter(|count| (2..=48).contains(count));
    let charged = purchase.charged.unwrap_or(false);

    let average_bp = match (charged, purchase.bank, installments) {
        (true, Some(bank), Some(count)) => bank_rates::for_purchase(bank, count).await,
        _ => None,
    };
    let charges = purchase
        .amount
        .as_deref()
        .and_then(money::parse_positive_cents)
        .zip(installments)
        .zip(purchase.charged)
        .and_then(|((amount, count), charged)| {
            let interest = if charged {
                let typed = purchase.annual_rate.as_deref().and_then(money::parse_positive_cents);
                let rate = typed.or(average_bp).filter(|rate| *rate <= 10_000)?;
                Some((rate, purchase.method.unwrap_or(Method::FixedCapital)))
            } else {
                None
            };

            Some(money::schedule(amount, count, interest))
        });

    Json(Preview {
        statement,
        first_cents: charges
            .as_ref()
            .and_then(|rows| rows.first())
            .map(|row| row.amount_cents),
        last_cents: charges
            .as_ref()
            .and_then(|rows| rows.last())
            .map(|row| row.amount_cents),
        interest_cents: charges.map(|rows| rows.iter().map(|row| row.interest_cents).sum()),
        average_bp,
    })
}
