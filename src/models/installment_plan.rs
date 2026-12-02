use laravel::auth::{Access, policy};
use laravel::model::model;
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::time::civil::Date;
use serde::{Deserialize, Serialize};

use crate::models::{Category, User};

/// How a bank spreads a purchase that charges interest.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Method {
    /// Equal capital every month plus interest on the balance, so payments shrink.
    FixedCapital,
    /// The same payment every month.
    FixedPayment,
}

/// A credit card purchase deferred into one scheduled expense per month.
#[model]
pub struct InstallmentPlan {
    pub id: i64,
    pub user_id: i64,
    pub card_id: Option<i64>,
    pub category: Category,
    pub description: String,
    pub total_cents: i64,
    pub installments: i32,
    pub first_charge_on: Date,
    pub annual_rate_bp: Option<i64>,
    pub method: Option<Method>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

pub struct InstallmentPlanPolicy;

#[policy]
impl InstallmentPlanPolicy {
    pub fn delete(user: &User, plan: &InstallmentPlan) -> Access {
        if user.id == plan.user_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }
}
