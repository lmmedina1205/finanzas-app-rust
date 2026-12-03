use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

use crate::models::Method;
use crate::money::{self, Charge};
use crate::services::bank_rates;

/// Nothing is saved: the whole simulation lives in the query string.
#[laravel::query]
#[derive(Serialize)]
pub struct Simulation {
    kind: Option<Product>,
    amount: Option<String>,
    months: Option<i32>,
    rate: Option<String>,
    period: Option<Period>,
    method: Option<Method>,
    /// One-off cost, such as the bank's fee for a cash advance.
    fee: Option<String>,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Product {
    Advance,
    Loan,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Period {
    Annual,
    Monthly,
}

#[derive(Serialize)]
struct Outcome {
    charges: Vec<Charge>,
    annual_rate_bp: i64,
    interest_cents: i64,
    fee_cents: i64,
    total_cents: i64,
}

pub async fn show(Query(simulation): Query<Simulation>) -> Page {
    let outcome = simulate(&simulation);

    inertia::render(
        "Simulator",
        props! {
            filters => simulation,
            outcome,
            bankRates => inertia::defer(bank_rates::latest),
            usuryBp => inertia::defer(bank_rates::usury_cap),
        },
    )
}

/// `None` until the amount, term and rate are all usable.
fn simulate(simulation: &Simulation) -> Option<Outcome> {
    let amount = money::parse_positive_cents(simulation.amount.as_deref()?)?;
    let months = simulation.months.filter(|months| (1..=120).contains(months))?;
    let typed = money::parse_cents(simulation.rate.as_deref()?)?;
    let annual_rate_bp = match simulation.period.unwrap_or(Period::Annual) {
        Period::Annual => typed,
        Period::Monthly => (((1.0 + typed as f64 / 10_000.0).powi(12) - 1.0) * 10_000.0).round() as i64,
    };
    if annual_rate_bp > 100_000 || amount < i64::from(months) {
        return None;
    }

    let fee_cents = simulation.fee.as_deref().and_then(money::parse_cents).unwrap_or(0);
    let method = simulation.method.unwrap_or(Method::FixedPayment);
    let interest = (annual_rate_bp > 0).then_some((annual_rate_bp, method));
    let charges = money::schedule(amount, months, interest);
    let interest_cents = charges.iter().map(|charge| charge.interest_cents).sum();

    Some(Outcome {
        annual_rate_bp,
        interest_cents,
        fee_cents,
        total_cents: amount + interest_cents + fee_cents,
        charges,
    })
}
