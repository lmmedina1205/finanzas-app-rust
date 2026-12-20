use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("cards", |table| {
            table.string("name").nullable();
        })
        .await
}
