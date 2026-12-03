//! The TRM, Colombia's official peso-per-dollar rate, published by the Superintendencia Financiera.

use laravel::cache;
use laravel::http::client;
use laravel::prelude::*;
use laravel::time::civil::Date;
use serde::{Deserialize, Serialize};
use serde_json::json;

const DATASET: &str = "https://www.datos.gov.co/resource/32sa-8pi3.json";

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ExchangeRate {
    /// Pesos per dollar, in cents.
    pub rate_cents: i64,
    pub valid_from: String,
    /// The rate published before this one, to show the change.
    pub previous_cents: Option<i64>,
}

/// The rate in force on `day`; `None` when the source is unavailable.
pub async fn on(day: Date) -> Option<ExchangeRate> {
    cache::remember(&format!("trm:{day}"), 6.hours(), async || fetch(day).await)
        .await
        .inspect_err(|error| tracing::warn!(?error, "the exchange rate is unavailable"))
        .ok()
        .flatten()
}

#[derive(Deserialize)]
struct Row {
    valor: String,
    vigenciadesde: String,
}

async fn fetch(day: Date) -> laravel::Result<Option<ExchangeRate>> {
    let response = client::get(DATASET)
        .query(json!({
            "$where": format!("vigenciadesde <= '{day}T00:00:00'"),
            "$order": "vigenciadesde DESC",
            "$limit": 2,
        }))
        .timeout(15.seconds())
        .await?;
    if !response.successful() {
        laravel::abort!(502, "The exchange rate source did not answer.");
    }

    let rows = response.json::<Vec<Row>>()?;
    let cents = |row: &Row| row.valor.parse::<f64>().map(|value| (value * 100.0).round() as i64);
    let Some(current) = rows.first() else {
        // Not cached as a miss, so the next request asks again...
        laravel::abort!(502, "No exchange rate was published.");
    };

    Ok(Some(ExchangeRate {
        rate_cents: cents(current)?,
        valid_from: current.vigenciadesde.chars().take(10).collect(),
        previous_cents: rows.get(1).map(cents).transpose()?,
    }))
}
