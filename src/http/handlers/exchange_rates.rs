use laravel::prelude::*;
use laravel::time::civil::Date;

use crate::services::exchange_rate;

#[laravel::query]
pub struct Day {
    date: Option<Date>,
}

/// `GET /exchange-rate?date=YYYY-MM-DD`: pesos per dollar, in cents. Today by default.
pub async fn show(Query(query): Query<Day>) -> Json<Option<exchange_rate::ExchangeRate>> {
    Json(exchange_rate::on(query.date.unwrap_or_else(crate::clock::today)).await)
}
