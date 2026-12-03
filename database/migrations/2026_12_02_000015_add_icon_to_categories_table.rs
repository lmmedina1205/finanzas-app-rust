use laravel::db::{self, AnyTransaction};

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("categories", |table| {
            table.string("icon").default("tag");
        })
        .await?;

    db::query!(
        tx,
        "UPDATE categories SET icon = CASE key
            WHEN 'salary' THEN 'wallet' WHEN 'other_income' THEN 'coins'
            WHEN 'food' THEN 'utensils' WHEN 'housing' THEN 'house'
            WHEN 'transport' THEN 'car' WHEN 'utilities' THEN 'zap'
            WHEN 'health' THEN 'heart_pulse' WHEN 'leisure' THEN 'gamepad'
            WHEN 'education' THEN 'graduation_cap' ELSE 'tag'
         END"
    )
    .update()
    .await?;

    Ok(())
}
