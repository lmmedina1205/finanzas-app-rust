use laravel::auth::{Access, policy};
use laravel::model::model;
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::time::civil::Date;
use serde::{Deserialize, Serialize};

use crate::models::User;

/// Where the money for a card payment came from.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Source {
    /// Money the app doesn't track, so no balance goes down.
    External,
    /// The cash balance built from recorded income.
    Cash,
    Debit,
}

#[model]
pub struct CardPayment {
    pub id: i64,
    pub user_id: i64,
    pub card_id: i64,
    pub source: Source,
    pub source_card_id: Option<i64>,
    pub amount_cents: i64,
    pub paid_on: Date,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl CardPayment {
    pub async fn owned_by(user: &User) -> laravel::Result<Vec<CardPayment>> {
        CardPayment::query()
            .filter(CardPayment::user_id.eq(user.id))
            .order_by(CardPayment::paid_on.desc())
            .order_by(CardPayment::id.desc())
            .get()
            .await
    }
}

pub struct CardPaymentPolicy;

#[policy]
impl CardPaymentPolicy {
    pub fn delete(user: &User, payment: &CardPayment) -> Access {
        if user.id == payment.user_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }
}
