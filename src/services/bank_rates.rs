//! Average credit card rates per bank, published weekly by the Superintendencia Financiera.

use laravel::cache;
use laravel::http::client;
use laravel::prelude::*;
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use serde_json::json;

use crate::models::Bank;

const DATASET: &str = "https://www.datos.gov.co/resource/qzsc-9esp.json";

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct BankRate {
    pub bank: Bank,
    /// The dataset's bucket, such as `Consumos entre 2 y 6 meses`.
    pub term: String,
    /// Effective annual rate in hundredths of a percent.
    pub rate_bp: i64,
    pub week: String,
}

/// The most recent week of each bank and term. Empty when the source is unavailable.
pub async fn latest() -> Vec<BankRate> {
    cache::remember("bank_rates", 24.hours(), fetch)
        .await
        .unwrap_or_else(|error| {
            tracing::warn!(?error, "bank rates are unavailable");
            Vec::new()
        })
}

pub async fn for_purchase(bank: Bank, installments: i32) -> Option<i64> {
    let term = term(installments);

    latest()
        .await
        .into_iter()
        .find(|rate| rate.bank == bank && rate.term == term)
        .map(|rate| rate.rate_bp)
}

fn term(installments: i32) -> &'static str {
    match installments {
        ..=1 => "Consumos a un mes",
        2..=6 => "Consumos entre 2 y 6 meses",
        7..=12 => "Consumos entre 7 y 12 meses",
        13..=18 => "Consumos entre 13 y 18 meses",
        19..=24 => "Consumos entre 19 y 24 meses",
        25..=36 => "Consumos entre 25 y 36 meses",
        _ => "Consumos a más de 36 meses",
    }
}

#[derive(Deserialize)]
struct Week {
    fecha_corte: String,
}

#[derive(Deserialize)]
struct Row {
    nombre_entidad: String,
    plazo_de_cr_dito: String,
    tasa: String,
}

/// Two small queries: filtering a range of weeks at once times out on the source.
async fn fetch() -> laravel::Result<Vec<BankRate>> {
    let weeks: Vec<Week> =
        query(json!({ "$select": "fecha_corte", "$order": "fecha_corte DESC", "$limit": 1 })).await?;
    let Some(week) = weeks.into_iter().next().map(|week| week.fecha_corte) else {
        return Ok(Vec::new());
    };
    let day: String = week.chars().take(10).collect();

    let filter = format!(
        "fecha_corte = '{day}T00:00:00' AND tasa_efectiva_promedio > 0 AND montos_desembolsados > 0 \
         AND producto_de_cr_dito in('Tarjeta de crédito para ingresos hasta 2 SMMLV', \
         'Tarjeta de crédito para ingresos superiores a 2 SMMLV')"
    );
    let rows: Vec<Row> = query(json!({
        "$select": "nombre_entidad, plazo_de_cr_dito, \
                    sum(tasa_efectiva_promedio * montos_desembolsados) / sum(montos_desembolsados) as tasa",
        "$where": filter,
        "$group": "nombre_entidad, plazo_de_cr_dito",
        "$limit": 1000,
    }))
    .await?;

    let mut rates = Vec::new();
    for row in rows {
        let Some(bank) = Bank::from_dataset(&row.nombre_entidad) else {
            continue;
        };

        rates.push(BankRate {
            bank,
            term: row.plazo_de_cr_dito,
            rate_bp: (row.tasa.parse::<f64>()? * 100.0).round() as i64,
            week: day.clone(),
        });
    }

    Ok(rates)
}

async fn query<T: DeserializeOwned>(parameters: serde_json::Value) -> laravel::Result<Vec<T>> {
    let response = client::get(DATASET).query(parameters).timeout(40.seconds()).await?;

    if !response.successful() {
        laravel::abort!(502, "The rates source did not answer.");
    }

    Ok(response.json()?)
}

/// The legal ceiling (usury) for consumer credit: 1.5 times the certified current rate.
pub async fn usury_cap() -> Option<i64> {
    cache::remember("usury_cap", 24.hours(), fetch_usury_cap)
        .await
        .inspect_err(|error| tracing::warn!(?error, "the usury cap is unavailable"))
        .ok()
        .flatten()
}

#[derive(Deserialize)]
struct Certified {
    interes_bancario_corriente: String,
}

async fn fetch_usury_cap() -> laravel::Result<Option<i64>> {
    let today = crate::clock::today();
    let response = client::get("https://www.datos.gov.co/resource/pare-7x5i.json")
        .query(json!({
            "$where": format!("modalidad = 'CONSUMO Y ORDINARIO' AND vigencia_desde <= '{today}T00:00:00'"),
            "$order": "vigencia_desde DESC",
            "$limit": 1,
        }))
        .timeout(30.seconds())
        .await?;
    if !response.successful() {
        laravel::abort!(502, "The rates source did not answer.");
    }

    let Some(row) = response.json::<Vec<Certified>>()?.into_iter().next() else {
        return Ok(None);
    };
    let current: f64 = row.interes_bancario_corriente.trim_end_matches('%').parse()?;

    Ok(Some((current * 150.0).round() as i64))
}
