use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("cards", |table| {
            // Nullable so cards saved before these existed stay valid until edited.
            table.string("bank").nullable();
            table.integer("cutoff_day").nullable();
            table.integer("payment_day").nullable();
        })
        .await
}
