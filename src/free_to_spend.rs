//! What is left to spend this month once everything already committed is set aside.

use laravel::time::civil::Date;
use serde::Serialize;

use crate::models::{Card, CardKind, Debt, DebtPayment, Direction, Goal, Kind, Recurring, User};
use crate::statements::Payment;

#[derive(Serialize)]
pub struct FreeToSpend {
    pub own_money_cents: i64,
    /// Repeating income still to arrive this month.
    pub income_cents: i64,
    /// Repeating expenses still to be paid this month without a credit card.
    pub fixed_cents: i64,
    /// Everything credit cards bill up to the end of the month, whenever it falls due.
    pub cards_cents: i64,
    pub debts_cents: i64,
    pub goals_cents: i64,
    pub free_cents: i64,
    pub per_day_cents: i64,
    pub days_left: i64,
}

pub async fn this_month(
    user: &User,
    cards: &[Card],
    statements: &[Payment],
    own_money_cents: i64,
) -> laravel::Result<FreeToSpend> {
    let today = crate::clock::today();
    let end = today.last_of_month();

    let mut income_cents = 0;
    let mut fixed_cents = 0;
    let mut cards_cents: i64 = statements
        .iter()
        .filter(|statement| statement.cutoff_on <= end)
        .map(|statement| statement.total_cents)
        .sum();

    for recurring in Recurring::query().filter(Recurring::user_id.eq(user.id)).get().await? {
        let credit = cards
            .iter()
            .find(|card| Some(card.id) == recurring.card_id && card.kind == CardKind::Credit);

        let mut date = recurring.next_on;
        while date <= end {
            match (recurring.kind, credit) {
                (Kind::Income, _) => income_cents += recurring.amount_cents,
                (Kind::Expense, None) => fixed_cents += recurring.amount_cents,
                (Kind::Expense, Some(card)) => {
                    // Charged after this month's cut, it is next month's money...
                    if card
                        .statement_for(date)
                        .is_none_or(|statement| statement.cutoff_on <= end)
                    {
                        cards_cents += recurring.amount_cents;
                    }
                }
            }
            date = recurring.after(date);
        }
    }

    let debts_cents = debts_due(user, end).await?;
    let goals_cents = goals_share(user, today).await?;
    let free_cents = own_money_cents + income_cents - fixed_cents - cards_cents - debts_cents - goals_cents;
    let days_left = i64::from(end.day() - today.day() + 1);

    Ok(FreeToSpend {
        own_money_cents,
        income_cents,
        fixed_cents,
        cards_cents,
        debts_cents,
        goals_cents,
        free_cents,
        per_day_cents: free_cents.max(0) / days_left,
        days_left,
    })
}

/// What is left of the debts owed to others with a deadline up to `end`.
async fn debts_due(user: &User, end: Date) -> laravel::Result<i64> {
    let mut total = 0;
    let debts = Debt::query()
        .filter(Debt::user_id.eq(user.id) & Debt::direction.eq(Direction::IOwe))
        .get()
        .await?;

    for debt in debts
        .into_iter()
        .filter(|debt| debt.due_on.is_some_and(|due| due <= end))
    {
        let paid = DebtPayment::query()
            .filter(DebtPayment::debt_id.eq(debt.id))
            .sum(DebtPayment::amount_cents)
            .await?
            .unwrap_or(0);
        total += (debt.amount_cents - paid).max(0);
    }

    Ok(total)
}

/// This month's share of what each goal still needs, spread evenly until its date.
async fn goals_share(user: &User, today: Date) -> laravel::Result<i64> {
    let month_number = |date: Date| i64::from(date.year()) * 12 + i64::from(date.month());

    Ok(Goal::query()
        .filter(Goal::user_id.eq(user.id))
        .get()
        .await?
        .iter()
        .map(|goal| {
            let months = (month_number(goal.target_date) - month_number(today) + 1).max(1);
            (goal.target_cents - goal.saved_cents).max(0) / months
        })
        .sum())
}
