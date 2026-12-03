use laravel::db::{self, AnyTransaction};

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("transactions", |table| {
            // The day of the purchase; `occurred_on` is when an instalment is billed.
            table.date("purchased_on").nullable();
        })
        .await?;

    // Plans never stored their purchase date, so the day they were recorded in Bogotá stands in.
    db::query!(
        tx,
        "UPDATE transactions SET purchased_on = CASE
            WHEN installment_plan_id IS NULL THEN occurred_on
            ELSE (SELECT date(created_at, '-5 hours') FROM installment_plans
                  WHERE installment_plans.id = transactions.installment_plan_id)
         END"
    )
    .update()
    .await?;

    Ok(())
}
