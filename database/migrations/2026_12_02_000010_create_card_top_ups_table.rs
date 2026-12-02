use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("card_top_ups", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.foreign_id("card_id").constrained().cascade_on_delete();
            table.string("source");
            table.big_integer("amount_cents");
            table.date("topped_up_on");
            table.timestamps();
            table.index(["user_id", "card_id"]);
        })
        .await
}
