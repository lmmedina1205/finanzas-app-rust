//! Records the repeating movements whose date has arrived.

use laravel::db;
use laravel::model::{create, update};

use crate::models::{Currency, Recurring, Transaction, User};

/// Catches up at most this many months for one series in a single visit.
const MAX_CATCH_UP: usize = 36;

pub async fn record_due(user: &User) -> laravel::Result<()> {
    let today = crate::clock::today();
    let due = Recurring::query()
        .filter(Recurring::user_id.eq(user.id) & Recurring::next_on.le(today))
        .get()
        .await?;

    for recurring in due {
        let mut date = recurring.next_on;

        for _ in 0..MAX_CATCH_UP {
            if date > today {
                break;
            }
            let following = recurring.after(date);

            db::transaction(async |_| {
                // Only the request that moves the date forward records it, so none is duplicated...
                let claimed = update!(
                    Recurring::query().filter(Recurring::id.eq(recurring.id) & Recurring::next_on.eq(date)) {
                        next_on: following
                    }
                )
                .await?;
                if claimed == 0 {
                    return Ok(());
                }

                create!(Transaction {
                    user_id: user.id,
                    kind: recurring.kind,
                    category: recurring.category.clone(),
                    amount_cents: recurring.amount_cents,
                    currency: Currency::Cop,
                    usd_cents: None::<i64>,
                    exchange_rate_cents: None::<i64>,
                    description: recurring.description.clone(),
                    occurred_on: date,
                    purchased_on: Some(date),
                    card_id: recurring.card_id,
                    installment_plan_id: None::<i64>,
                    installment_number: None::<i32>,
                })
                .await?;

                Ok(())
            })
            .await?;

            date = following;
        }
    }

    Ok(())
}
