use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("installment_plans", |table| {
            // Effective annual rate in hundredths of a percent; null means interest-free.
            table.big_integer("annual_rate_bp").nullable();
            table.string("method").nullable();
        })
        .await?;

    tx.schema()
        .alter("transactions", |table| {
            table.big_integer("interest_cents").default(0);
        })
        .await
}
