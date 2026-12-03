use laravel::auth::{Access, policy};
use laravel::model::model;
use laravel::time::Timestamp;
use laravel::time::civil::Date;

use crate::models::{Kind, User, day_of_month, next_month};

/// A movement that repeats every month, in pesos.
#[model]
pub struct Recurring {
    pub id: i64,
    pub user_id: i64,
    pub kind: Kind,
    pub category: String,
    pub description: String,
    pub amount_cents: i64,
    pub card_id: Option<i64>,
    pub day: i32,
    /// The first date not yet recorded.
    pub next_on: Date,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl Recurring {
    /// The date that follows `date` in this series.
    pub fn after(&self, date: Date) -> Date {
        day_of_month(next_month(date), self.day)
    }
}

pub struct RecurringPolicy;

#[policy]
impl RecurringPolicy {
    pub fn update(user: &User, recurring: &Recurring) -> Access {
        Self::owner(user, recurring)
    }

    pub fn delete(user: &User, recurring: &Recurring) -> Access {
        Self::owner(user, recurring)
    }
}

impl RecurringPolicy {
    fn owner(user: &User, recurring: &Recurring) -> Access {
        if user.id == recurring.user_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }
}
