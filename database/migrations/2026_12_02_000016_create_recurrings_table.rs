use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("recurrings", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("kind");
            table.string("category");
            table.string("description");
            table.big_integer("amount_cents");
            table.foreign_id("card_id").nullable().constrained().null_on_delete();
            // The day of the month it falls on, kept so short months don't shift it for good.
            table.integer("day");
            table.date("next_on");
            table.timestamps();
            table.index(["user_id", "next_on"]);
        })
        .await
}
