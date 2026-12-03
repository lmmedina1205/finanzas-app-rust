use laravel::auth::{Access, policy};
use laravel::model::model;
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::time::civil::Date;
use serde::{Deserialize, Serialize};

use crate::models::User;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Direction {
    IOwe,
    OwedToMe,
}

/// An informal debt with a person, kept apart from balances and budgets.
#[model]
pub struct Debt {
    pub id: i64,
    pub user_id: i64,
    pub direction: Direction,
    pub person: String,
    pub concept: Option<String>,
    pub amount_cents: i64,
    pub borrowed_on: Date,
    pub due_on: Option<Date>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct DebtPayment {
    pub id: i64,
    pub debt_id: i64,
    pub amount_cents: i64,
    pub paid_on: Date,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

pub struct DebtPolicy;

#[policy]
impl DebtPolicy {
    pub fn update(user: &User, debt: &Debt) -> Access {
        Self::owner(user, debt)
    }

    pub fn delete(user: &User, debt: &Debt) -> Access {
        Self::owner(user, debt)
    }
}

impl DebtPolicy {
    fn owner(user: &User, debt: &Debt) -> Access {
        if user.id == debt.user_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }
}
