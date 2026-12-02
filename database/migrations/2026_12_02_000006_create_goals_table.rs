use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("goals", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("name");
            table.big_integer("target_cents");
            table.big_integer("saved_cents");
            table.date("target_date");
            table.timestamps();
            table.index(["user_id"]);
        })
        .await
}
