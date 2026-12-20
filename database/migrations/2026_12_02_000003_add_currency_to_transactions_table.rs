use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("transactions", |table| {
            table.string("currency").default("cop");
            table.big_integer("usd_cents").nullable();
            table.big_integer("exchange_rate_cents").nullable();
        })
        .await
}
