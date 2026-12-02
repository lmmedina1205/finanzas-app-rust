use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("installment_plans", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.foreign_id("card_id").nullable().constrained().null_on_delete();
            table.string("category");
            table.string("description");
            table.big_integer("total_cents");
            table.integer("installments");
            table.date("first_charge_on");
            table.timestamps();
            table.index(["user_id"]);
        })
        .await?;

    tx.schema()
        .alter("transactions", |table| {
            table.foreign_id("card_id").nullable().constrained().null_on_delete();
            table
                .foreign_id("installment_plan_id")
                .nullable()
                .constrained()
                .cascade_on_delete();
            table.integer("installment_number").nullable();
        })
        .await
}
