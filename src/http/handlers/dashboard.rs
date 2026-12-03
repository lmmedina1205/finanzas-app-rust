use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::time::Span;
use laravel::time::civil::{Date, date};
use serde::Serialize;

use crate::free_to_spend;
use crate::models::{Budget, Card, CardKind, CardPayment, CardTopUp, Kind, Source, Transaction, User};
use crate::services::exchange_rate;
use crate::statements;

#[laravel::query]
pub struct Period {
    /// `YYYY-MM`; anything else falls back to the current month.
    month: Option<String>,
}

#[derive(Default, Serialize)]
struct Totals {
    income: i64,
    expense: i64,
}

#[derive(Serialize)]
struct MonthTotals {
    month: String,
    income: i64,
    expense: i64,
}

#[derive(Serialize)]
struct Spending {
    category: String,
    spent: i64,
    /// The part of `spent` that is a fixed instalment.
    fixed: i64,
    limit: Option<i64>,
}

#[laravel::auth::page(home)]
pub async fn show(user: Authenticated<User>, Query(period): Query<Period>) -> laravel::Result<Page> {
    let first = period
        .month
        .and_then(|month| format!("{month}-01").parse::<Date>().ok())
        .unwrap_or_else(|| {
            let today = crate::clock::today();
            date(today.year(), today.month(), 1)
        });

    let transactions = Transaction::query()
        .filter(Transaction::owned_by(&user) & Transaction::within(first, first.last_of_month()))
        .order_by(Transaction::occurred_on.desc())
        .order_by(Transaction::id.desc())
        .get()
        .await?;

    let budgets = Budget::query().filter(Budget::user_id.eq(user.id)).get().await?;

    let mut totals = Totals::default();
    for transaction in &transactions {
        match transaction.kind {
            Kind::Income => totals.income += transaction.amount_cents,
            Kind::Expense => totals.expense += transaction.amount_cents,
        }
    }

    let spending = spending_by_category(&transactions, &budgets);
    let recent: Vec<_> = transactions.into_iter().take(5).collect();
    let month = first.strftime("%Y-%m").to_string();

    let cards = Card::owned_by(&user).await?;

    let payments = statements::upcoming(&user, &cards).await?;

    let history = history(&user, first).await?;
    let funds = statements::funds(&user, &cards).await?;
    // Card purchases already came out of each card's funds, so only the rest moves the cash...
    let cash = cash(&user).await?;
    // Money of one's own, what the cards are owed and the unused credit are never added together...
    let of_kind = |kind| funds.iter().filter(move |card| card.kind == kind);
    let own_money = cash + of_kind(CardKind::Debit).map(|card| card.remaining_cents).sum::<i64>();
    let owed: i64 = of_kind(CardKind::Credit).map(|card| card.owed_cents).sum();
    let credit_available: i64 = of_kind(CardKind::Credit).map(|card| card.remaining_cents).sum();
    let has_income = Transaction::query()
        .filter(Transaction::owned_by(&user) & Transaction::kind.eq(Kind::Income))
        .exists()
        .await?;

    let free = free_to_spend::this_month(&user, &cards, &payments, own_money).await?;

    Ok(inertia::render(
        "Dashboard",
        props! { free, month, history, own_money, owed, credit_available, has_income, cash, funds, totals, spending, recent, payments, dollar => inertia::defer(async || exchange_rate::on(crate::clock::today()).await) },
    ))
}

/// Income and expense of the six months ending with `last`, oldest first.
async fn history(user: &User, last: Date) -> laravel::Result<Vec<MonthTotals>> {
    let start = last.checked_sub(Span::new().months(5))?;
    let transactions = Transaction::query()
        .filter(Transaction::owned_by(user) & Transaction::within(start, last.last_of_month()))
        .get()
        .await?;

    let mut history = Vec::new();
    for offset in 0..6 {
        let first = start.checked_add(Span::new().months(offset))?;
        let total = |kind| {
            transactions
                .iter()
                .filter(|transaction| transaction.kind == kind)
                .filter(|transaction| (first..=first.last_of_month()).contains(&transaction.occurred_on))
                .map(|transaction| transaction.amount_cents)
                .sum()
        };

        history.push(MonthTotals {
            month: first.strftime("%Y-%m").to_string(),
            income: total(Kind::Income),
            expense: total(Kind::Expense),
        });
    }

    Ok(history)
}

/// Income minus the expenses paid without a card and the card payments made in cash.
async fn cash(user: &User) -> laravel::Result<i64> {
    let sum = async |kind| {
        Transaction::query()
            .filter(
                Transaction::owned_by(user)
                    & Transaction::kind.eq(kind)
                    & Transaction::charged_by(crate::clock::today())
                    & (Transaction::kind.eq(Kind::Income) | Transaction::card_id.is_null()),
            )
            .sum(Transaction::amount_cents)
            .await
    };

    let card_payments = CardPayment::query()
        .filter(CardPayment::user_id.eq(user.id) & CardPayment::source.eq(Source::Cash))
        .sum(CardPayment::amount_cents)
        .await?;

    let top_ups = CardTopUp::query()
        .filter(CardTopUp::user_id.eq(user.id) & CardTopUp::source.eq(Source::Cash))
        .sum(CardTopUp::amount_cents)
        .await?;

    Ok(sum(Kind::Income).await?.unwrap_or(0)
        - sum(Kind::Expense).await?.unwrap_or(0)
        - card_payments.unwrap_or(0)
        - top_ups.unwrap_or(0))
}

/// Every category with spending or a budget this month, biggest spending first.
fn spending_by_category(transactions: &[Transaction], budgets: &[Budget]) -> Vec<Spending> {
    let mut spending: Vec<Spending> = budgets
        .iter()
        .map(|budget| Spending {
            category: budget.category.clone(),
            spent: 0,
            fixed: 0,
            limit: Some(budget.limit_cents),
        })
        .collect();

    for transaction in transactions
        .iter()
        .filter(|transaction| transaction.kind == Kind::Expense)
    {
        let fixed = if transaction.installment_plan_id.is_some() {
            transaction.amount_cents
        } else {
            0
        };

        match spending.iter_mut().find(|row| row.category == transaction.category) {
            Some(row) => {
                row.spent += transaction.amount_cents;
                row.fixed += fixed;
            }
            None => spending.push(Spending {
                category: transaction.category.clone(),
                spent: transaction.amount_cents,
                fixed,
                limit: None,
            }),
        }
    }

    spending.sort_by_key(|row| std::cmp::Reverse(row.spent));
    spending
}
