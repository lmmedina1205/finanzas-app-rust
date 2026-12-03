use laravel::auth::{Access, policy};
use laravel::db::Condition;
use laravel::model::model;
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::time::civil::Date;
use serde::{Deserialize, Serialize};

use crate::models::User;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Kind {
    Income,
    Expense,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Currency {
    Cop,
    Usd,
}

#[model]
pub struct Transaction {
    pub id: i64,
    pub user_id: i64,
    pub kind: Kind,
    pub category: String,
    /// Always Colombian pesos, so totals never mix currencies.
    pub amount_cents: i64,
    pub currency: Currency,
    pub usd_cents: Option<i64>,
    pub exchange_rate_cents: Option<i64>,
    pub description: String,
    pub card_id: Option<i64>,
    pub installment_plan_id: Option<i64>,
    pub installment_number: Option<i32>,
    /// The part of `amount_cents` that is interest.
    #[default]
    pub interest_cents: i64,
    pub occurred_on: Date,
    /// The day of the purchase; `occurred_on` is when it is billed.
    #[default]
    pub purchased_on: Option<Date>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl Transaction {
    pub fn owned_by(user: &User) -> Condition {
        Transaction::user_id.eq(user.id)
    }

    /// Everything except instalments that haven't been charged yet.
    pub fn charged_by(day: Date) -> Condition {
        Transaction::installment_plan_id.is_null() | Transaction::occurred_on.le(day)
    }

    pub fn within(first: Date, last: Date) -> Condition {
        Transaction::occurred_on.between(first, last)
    }
}

pub struct TransactionPolicy;

#[policy]
impl TransactionPolicy {
    pub fn update(user: &User, transaction: &Transaction) -> Access {
        Self::owner(user, transaction)
    }

    pub fn delete(user: &User, transaction: &Transaction) -> Access {
        Self::owner(user, transaction)
    }
}

impl TransactionPolicy {
    fn owner(user: &User, transaction: &Transaction) -> Access {
        if user.id == transaction.user_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }
}
