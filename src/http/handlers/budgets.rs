use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;
use laravel::time::Span;
use laravel::time::civil::date;
use laravel::validation::invalid;
use serde::Serialize;

use crate::models::{Budget, BudgetPolicy, Category, InstallmentPlan, Kind, Transaction, User};
use crate::money;

/// How many months of fixed instalments to project, starting with the current one.
const MONTHS_AHEAD: i32 = 6;

#[derive(Serialize)]
struct Month {
    month: String,
    charges: Vec<Transaction>,
}

#[derive(Serialize)]
struct Purchase {
    #[serde(flatten)]
    plan: InstallmentPlan,
    charged: usize,
    remaining_cents: i64,
    interest_cents: i64,
}

#[laravel::input]
#[validate(authenticated)]
pub struct BudgetForm {
    #[validate(required.message("Elige una categoría."))]
    category: String,
    #[validate(required.message("Escribe un monto."))]
    amount: String,
}

pub async fn index(user: Authenticated<User>) -> laravel::Result<Page> {
    let budgets = Budget::query()
        .filter(Budget::user_id.eq(user.id))
        .order_by(Budget::id.asc())
        .get()
        .await?;

    let months = upcoming_charges(&user).await?;
    let purchases = purchases(&user).await?;

    Ok(inertia::render("Budgets/Index", props! { budgets, months, purchases }))
}

async fn upcoming_charges(user: &User) -> laravel::Result<Vec<Month>> {
    let today = crate::clock::today();
    let start = date(today.year(), today.month(), 1);

    let mut months = Vec::new();
    for offset in 0..MONTHS_AHEAD {
        let first = start.checked_add(Span::new().months(offset))?;
        let charges = Transaction::query()
            .filter(
                Transaction::owned_by(user)
                    & Transaction::installment_plan_id.is_not_null()
                    & Transaction::within(first, first.last_of_month()),
            )
            .order_by(Transaction::id.asc())
            .get()
            .await?;

        months.push(Month {
            month: first.strftime("%Y-%m").to_string(),
            charges,
        });
    }

    Ok(months)
}

/// Instalment purchases that still have charges to come.
async fn purchases(user: &User) -> laravel::Result<Vec<Purchase>> {
    let today = crate::clock::today();
    let plans = InstallmentPlan::query()
        .filter(InstallmentPlan::user_id.eq(user.id))
        .order_by(InstallmentPlan::id.desc())
        .get()
        .await?;

    let mut purchases = Vec::new();
    for plan in plans {
        let charges = Transaction::query()
            .filter(Transaction::installment_plan_id.eq(plan.id))
            .get()
            .await?;
        let pending: Vec<_> = charges.iter().filter(|charge| charge.occurred_on > today).collect();

        if pending.is_empty() {
            continue;
        }

        purchases.push(Purchase {
            charged: plan.installments as usize - pending.len(),
            remaining_cents: pending.iter().map(|charge| charge.amount_cents).sum(),
            interest_cents: charges.iter().map(|charge| charge.interest_cents).sum(),
            plan,
        });
    }

    Ok(purchases)
}

/// Sets the monthly limit of a category, replacing any previous one.
pub async fn store(user: Authenticated<User>, Valid(form): Valid<BudgetForm>) -> laravel::Result<Redirect> {
    let Some(limit_cents) = money::parse_positive_cents(&form.amount) else {
        invalid!(amount => "Escribe un valor mayor que cero, por ejemplo 500.000.");
    };
    if !Category::accepts(&user, &form.category, Kind::Expense).await? {
        invalid!(category => "Los presupuestos son solo para gastos.");
    }

    Budget::update_or_create(
        Budget::user_id.eq(user.id) & Budget::category.eq(form.category),
        create!(Budget { limit_cents, .. }),
    )
    .await?;

    inertia::flash("toast", "Presupuesto guardado.")?;

    Ok(Redirect::back())
}

pub async fn destroy(user: Authenticated<User>, budget: Budget) -> laravel::Result<Redirect> {
    user.authorize(BudgetPolicy::delete, &budget).await?;

    budget.delete().await?;

    inertia::flash("toast", "Presupuesto eliminado.")?;

    Ok(Redirect::back())
}
