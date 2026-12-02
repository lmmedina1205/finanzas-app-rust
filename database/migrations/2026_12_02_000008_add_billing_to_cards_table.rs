use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("cards", |table| {
            // Nullable so cards saved before these existed stay valid until edited.
            table.string("bank").nullable();
            table.integer("cutoff_day").nullable();
            table.integer("payment_day").nullable();
        })
        .await
}
