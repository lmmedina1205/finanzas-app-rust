use laravel::auth::{Access, policy};
use laravel::model::model;
use laravel::time::Timestamp;
use laravel::time::civil::Date;

use crate::models::User;

#[model]
pub struct Goal {
    pub id: i64,
    pub user_id: i64,
    pub name: String,
    pub target_cents: i64,
    pub saved_cents: i64,
    pub target_date: Date,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

pub struct GoalPolicy;

#[policy]
impl GoalPolicy {
    pub fn update(user: &User, goal: &Goal) -> Access {
        Self::owner(user, goal)
    }

    pub fn delete(user: &User, goal: &Goal) -> Access {
        Self::owner(user, goal)
    }
}

impl GoalPolicy {
    fn owner(user: &User, goal: &Goal) -> Access {
        if user.id == goal.user_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }
}
