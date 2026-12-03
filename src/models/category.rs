use laravel::auth::{Access, policy};
use laravel::model::{create, model};
use laravel::time::Timestamp;

use crate::models::{Kind, User};

/// What every account starts with: key, name, kind, colour and icon.
const DEFAULTS: [(&str, &str, Kind, &str, &str); 10] = [
    ("salary", "Salario", Kind::Income, "#047857", "wallet"),
    ("other_income", "Otros ingresos", Kind::Income, "#14b8a6", "coins"),
    ("food", "Alimentación", Kind::Expense, "#0ea5e9", "utensils"),
    ("housing", "Vivienda", Kind::Expense, "#047857", "house"),
    ("transport", "Transporte", Kind::Expense, "#f59e0b", "car"),
    ("utilities", "Servicios", Kind::Expense, "#8b5cf6", "zap"),
    ("health", "Salud", Kind::Expense, "#ec4899", "heart_pulse"),
    ("leisure", "Ocio", Kind::Expense, "#f97316", "gamepad"),
    ("education", "Educación", Kind::Expense, "#14b8a6", "graduation_cap"),
    ("other", "Otros", Kind::Expense, "#64748b", "tag"),
];

#[model]
pub struct Category {
    pub id: i64,
    pub user_id: i64,
    /// Stored on transactions, budgets and plans, so renaming never rewrites them.
    pub key: String,
    pub name: String,
    pub kind: Kind,
    pub color: String,
    /// The name of one of the icons the interface offers.
    pub icon: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl Category {
    /// The user's categories, creating the starting set the first time.
    pub async fn of(user: &User) -> laravel::Result<Vec<Category>> {
        let query = || {
            Category::query()
                .filter(Category::user_id.eq(user.id))
                .order_by(Category::id.asc())
        };

        let categories = query().get().await?;
        if !categories.is_empty() {
            return Ok(categories);
        }

        for (key, name, kind, color, icon) in DEFAULTS {
            // Concurrent first requests resolve to the same row...
            Category::first_or_create(
                Category::user_id.eq(user.id) & Category::key.eq(key),
                create!(Category {
                    name,
                    kind,
                    color,
                    icon,
                    ..
                }),
            )
            .await?;
        }

        query().get().await
    }

    /// Whether `key` is one of the user's categories for that kind of movement.
    pub async fn accepts(user: &User, key: &str, kind: Kind) -> laravel::Result<bool> {
        Ok(Category::of(user)
            .await?
            .iter()
            .any(|category| category.key == key && category.kind == kind))
    }
}

pub struct CategoryPolicy;

#[policy]
impl CategoryPolicy {
    pub fn update(user: &User, category: &Category) -> Access {
        Self::owner(user, category)
    }

    pub fn delete(user: &User, category: &Category) -> Access {
        Self::owner(user, category)
    }
}

impl CategoryPolicy {
    fn owner(user: &User, category: &Category) -> Access {
        if user.id == category.user_id {
            Access::allow()
        } else {
            Access::deny_as_not_found()
        }
    }
}
