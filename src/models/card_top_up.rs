use laravel::auth::{Access, policy};
use laravel::model::model;
use laravel::time::Timestamp;
use laravel::time::civil::Date;

use crate::models::{Source, User};

/// Money loaded onto a debit or rechargeable card.
#[model]
pub struct CardTopUp {
    pub id: i64,
    pub user_id: i64,
    pub card_id: i64,
    /// Either money the app doesn't track or the recorded cash.
    pub source: Source,
    pub amount_cents: i64,
    pub topped_up_on: Date,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl CardTopUp {
    pub async fn owned_by(user: &User) -> laravel::Result<Vec<CardTopUp>> {
        CardTopUp::query()
            .filter(CardTopUp::user_id.eq(user.id))
            .order_by(CardTopUp::topped_up_on.desc())
            .order_by(CardTopUp::id.desc())
            .get()
            .await
    }
}

pub struct CardTopUpPolicy;

#[policy]
impl CardTopUpPolicy {
    pub fn delete(user: &User, top_up: &CardTopUp) -> Access {
        if user.id == top_up.user_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }
}
