use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("debts", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("direction");
            table.string("person");
            table.string("concept").nullable();
            table.big_integer("amount_cents");
            table.date("borrowed_on");
            table.date("due_on").nullable();
            table.timestamps();
            table.index(["user_id"]);
        })
        .await?;

    tx.schema()
        .create("debt_payments", |table| {
            table.id();
            table.foreign_id("debt_id").constrained().cascade_on_delete();
            table.big_integer("amount_cents");
            table.date("paid_on");
            table.timestamps();
            table.index(["debt_id"]);
        })
        .await
}
