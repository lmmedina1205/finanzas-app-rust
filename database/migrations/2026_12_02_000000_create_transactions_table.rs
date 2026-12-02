use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("transactions", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("kind");
            table.string("category");
            table.big_integer("amount_cents");
            table.string("description");
            table.date("occurred_on");
            table.timestamps();

            table.index(["user_id", "occurred_on"]);
        })
        .await
}
