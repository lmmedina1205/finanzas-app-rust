use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("budgets", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("category");
            table.big_integer("limit_cents");
            table.timestamps();

            table.unique(["user_id", "category"]);
        })
        .await
}
