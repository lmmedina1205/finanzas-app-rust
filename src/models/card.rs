use laravel::auth::{Access, policy};
use laravel::model::model;
use laravel::prelude::*;
use laravel::time::civil::{Date, date};
use laravel::time::{Span, Timestamp};
use serde::{Deserialize, Serialize};

use crate::models::User;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum CardKind {
    Debit,
    Credit,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Franchise {
    Visa,
    Mastercard,
    AmericanExpress,
    DinersClub,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Bank {
    Bancolombia,
    Davivienda,
    Bogota,
    Bbva,
    Nu,
    Falabella,
    Occidente,
    AvVillas,
    CajaSocial,
    Popular,
    Serfinanza,
    Tuya,
    Itau,
    Bancoomeva,
    GnbSudameris,
    Banagrario,
    Finandina,
    Lulo,
    Nequi,
    Other,
}

impl Bank {
    /// Matches the entity names used by the Superintendencia Financiera's datasets.
    pub fn from_dataset(name: &str) -> Option<Self> {
        match name {
            "Bancolombia" => Some(Self::Bancolombia),
            "Banco Davivienda" => Some(Self::Davivienda),
            "Banco de Bogotá" => Some(Self::Bogota),
            "BBVA Colombia" => Some(Self::Bbva),
            "Nu Colombia C.F." => Some(Self::Nu),
            "Banco Falabella S.A." => Some(Self::Falabella),
            "Banco de Occidente" => Some(Self::Occidente),
            "AV Villas" => Some(Self::AvVillas),
            "Banco Caja Social S.A." => Some(Self::CajaSocial),
            "Banco Popular" => Some(Self::Popular),
            "Banco Serfinanza S.A." => Some(Self::Serfinanza),
            "Tuya" => Some(Self::Tuya),
            "Itaú" => Some(Self::Itau),
            "Bancoomeva" => Some(Self::Bancoomeva),
            "Banco GNB Sudameris" => Some(Self::GnbSudameris),
            "Banagrario" => Some(Self::Banagrario),
            "Finandina" => Some(Self::Finandina),
            "Lulo Bank" => Some(Self::Lulo),
            _ => None,
        }
    }
}

/// One billing cycle: purchases up to `cutoff_on` are paid by `due_on`.
#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
pub struct Statement {
    pub cutoff_on: Date,
    pub due_on: Date,
}

/// Only the last four digits are ever stored, never the full number or security code.
#[model]
pub struct Card {
    pub id: i64,
    pub user_id: i64,
    pub kind: CardKind,
    pub franchise: Franchise,
    pub last_four: String,
    pub available_cents: i64,
    /// Last day of the month printed on the card.
    pub expires_on: Date,
    pub fee_ends_on: Option<Date>,
    pub bank: Option<Bank>,
    pub cutoff_day: Option<i32>,
    pub payment_day: Option<i32>,
    pub name: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl Card {
    /// The cycle that bills a purchase made on `day`; `None` without a billing cycle.
    pub fn statement_for(&self, day: Date) -> Option<Statement> {
        if self.kind != CardKind::Credit {
            return None;
        }
        Some(billing_statement(self.cutoff_day?, self.payment_day?, day))
    }

    pub async fn owned_by(user: &User) -> laravel::Result<Vec<Card>> {
        Card::query()
            .filter(Card::user_id.eq(user.id))
            .order_by(Card::id.asc())
            .get()
            .await
    }
}

/// The cycle that bills a purchase made on `day`, and the date to pay it by.
pub fn billing_statement(cutoff_day: i32, payment_day: i32, day: Date) -> Statement {
    let mut cutoff_on = day_of_month(day, cutoff_day);
    if day > cutoff_on {
        cutoff_on = day_of_month(next_month(day), cutoff_day);
    }

    let mut due_on = day_of_month(cutoff_on, payment_day);
    if due_on <= cutoff_on {
        due_on = day_of_month(next_month(cutoff_on), payment_day);
    }

    Statement { cutoff_on, due_on }
}

/// `day` within the month of `month`, or its last day when the month is shorter.
pub fn day_of_month(month: Date, day: i32) -> Date {
    let day = day.clamp(1, i32::from(month.days_in_month())) as i8;

    date(month.year(), month.month(), day)
}

pub fn next_month(day: Date) -> Date {
    day.first_of_month().saturating_add(Span::new().months(1))
}

pub struct CardPolicy;

#[policy]
impl CardPolicy {
    pub fn update(user: &User, card: &Card) -> Access {
        Self::owner(user, card)
    }

    pub fn delete(user: &User, card: &Card) -> Access {
        Self::owner(user, card)
    }
}

impl CardPolicy {
    fn owner(user: &User, card: &Card) -> Access {
        if user.id == card.user_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }
}
