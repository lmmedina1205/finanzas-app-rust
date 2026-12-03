use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::time::Span;
use laravel::time::civil::{Date, date};
use serde::Serialize;

use crate::models::{Kind, Transaction, User};

/// The longest period one report covers.
const MAX_MONTHS: i32 = 24;

#[laravel::query]
pub struct Range {
    /// `YYYY-MM`; both default to the current month.
    from: Option<String>,
    to: Option<String>,
    category: Option<String>,
}

#[derive(Serialize)]
struct Total {
    category: String,
    total: i64,
    count: usize,
}

#[derive(Serialize)]
struct Month {
    month: String,
    total: i64,
}

pub async fn show(user: Authenticated<User>, Query(range): Query<Range>) -> laravel::Result<Page> {
    let today = crate::clock::today();
    let this_month = date(today.year(), today.month(), 1);
    let parse = |month: &Option<String>| {
        month
            .as_deref()
            .and_then(|month| format!("{month}-01").parse::<Date>().ok())
            .unwrap_or(this_month)
    };

    let to = parse(&range.to);
    let earliest = to.checked_sub(Span::new().months(MAX_MONTHS - 1))?;
    let from = parse(&range.from).clamp(earliest, to);

    let expenses = Transaction::query()
        .filter(
            Transaction::owned_by(&user)
                & Transaction::kind.eq(Kind::Expense)
                & Transaction::within(from, to.last_of_month()),
        )
        .order_by(Transaction::occurred_on.desc())
        .order_by(Transaction::id.desc())
        .get()
        .await?;

    let mut totals: Vec<Total> = Vec::new();
    for expense in &expenses {
        match totals.iter_mut().find(|row| row.category == expense.category) {
            Some(row) => {
                row.total += expense.amount_cents;
                row.count += 1;
            }
            None => totals.push(Total {
                category: expense.category.clone(),
                total: expense.amount_cents,
                count: 1,
            }),
        }
    }
    totals.sort_by_key(|row| std::cmp::Reverse(row.total));

    let detail: Vec<_> = expenses
        .into_iter()
        .filter(|expense| range.category.as_ref().is_none_or(|key| *key == expense.category))
        .collect();

    let mut months = Vec::new();
    let mut month = from;
    while month <= to {
        months.push(Month {
            month: month.strftime("%Y-%m").to_string(),
            total: detail
                .iter()
                .filter(|expense| (month..=month.last_of_month()).contains(&expense.occurred_on))
                .map(|expense| expense.amount_cents)
                .sum(),
        });
        month = month.checked_add(Span::new().months(1))?;
    }

    Ok(inertia::render(
        "Reports",
        props! {
            from => from.strftime("%Y-%m").to_string(),
            to => to.strftime("%Y-%m").to_string(),
            category => range.category,
            totals,
            months,
            detail,
        },
    ))
}
