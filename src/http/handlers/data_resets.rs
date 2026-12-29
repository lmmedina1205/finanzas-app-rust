use laravel::auth::Authenticated;
use laravel::hash::Password;
use laravel::inertia;
use laravel::prelude::*;

use crate::models::{
    Budget, Card, CardPayment, CardTopUp, Debt, DebtPayment, Goal, InstallmentPlan, Recurring, Transaction, User,
};

#[laravel::input]
#[validate(authenticated)]
pub struct DataReset {
    #[validate(
        required.message("Escribe tu contraseña para confirmar."),
        current_password.message("La contraseña no es correcta."),
    )]
    current_password: Password,
}

/// Empties the account's money data and keeps the account and its categories.
pub async fn destroy(user: Authenticated<User>, Valid(_form): Valid<DataReset>) -> laravel::Result<Redirect> {
    wipe(&user).await?;

    inertia::flash("toast", "Tus datos se borraron. Empiezas de cero.")?;

    Ok(Redirect::to("/"))
}

pub async fn wipe(user: &User) -> laravel::Result<()> {
    let debts = Debt::query().filter(Debt::user_id.eq(user.id)).select_column(Debt::id);
    DebtPayment::query()
        .filter(DebtPayment::debt_id.is_in(debts))
        .delete()
        .await?;

    Transaction::query()
        .filter(Transaction::user_id.eq(user.id))
        .delete()
        .await?;
    InstallmentPlan::query()
        .filter(InstallmentPlan::user_id.eq(user.id))
        .delete()
        .await?;
    CardPayment::query()
        .filter(CardPayment::user_id.eq(user.id))
        .delete()
        .await?;
    CardTopUp::query()
        .filter(CardTopUp::user_id.eq(user.id))
        .delete()
        .await?;
    Recurring::query()
        .filter(Recurring::user_id.eq(user.id))
        .delete()
        .await?;
    Budget::query().filter(Budget::user_id.eq(user.id)).delete().await?;
    Goal::query().filter(Goal::user_id.eq(user.id)).delete().await?;
    Debt::query().filter(Debt::user_id.eq(user.id)).delete().await?;
    Card::query().filter(Card::user_id.eq(user.id)).delete().await?;

    Ok(())
}
