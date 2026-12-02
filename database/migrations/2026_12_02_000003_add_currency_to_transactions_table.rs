use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("transactions", |table| {
            table.string("currency").default("cop");
            table.big_integer("usd_cents").nullable();
            table.big_integer("exchange_rate_cents").nullable();
        })
        .await
}
