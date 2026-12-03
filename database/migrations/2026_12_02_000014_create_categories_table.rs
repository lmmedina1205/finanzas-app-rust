use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("categories", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            // What transactions, budgets and plans store; it never changes when a category is renamed.
            table.string("key");
            table.string("name");
            table.string("kind");
            table.string("color").length(7);
            table.timestamps();
            table.unique(["user_id", "key"]);
        })
        .await
}
