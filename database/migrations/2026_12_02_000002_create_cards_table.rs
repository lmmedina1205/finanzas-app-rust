use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("cards", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.index(["user_id"]);
            table.string("kind");
            table.string("last_four").length(4);
            table.big_integer("available_cents");
            table.date("expires_on");
            table.date("fee_ends_on").nullable();
            table.timestamps();
        })
        .await
}
