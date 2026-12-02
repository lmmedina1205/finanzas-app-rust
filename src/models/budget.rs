use laravel::auth::{Access, policy};
use laravel::model::model;
use laravel::time::Timestamp;

use crate::models::{Category, User};

#[model]
pub struct Budget {
    pub id: i64,
    pub user_id: i64,
    pub category: Category,
    pub limit_cents: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

pub struct BudgetPolicy;

#[policy]
impl BudgetPolicy {
    pub fn delete(user: &User, budget: &Budget) -> Access {
        if user.id == budget.user_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }
}
