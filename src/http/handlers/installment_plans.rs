use laravel::auth::Authenticated;
use laravel::inertia;
use laravel::prelude::*;

use crate::models::{InstallmentPlan, InstallmentPlanPolicy, User};

/// Removes the purchase along with every one of its monthly charges.
pub async fn destroy(user: Authenticated<User>, installment_plan: InstallmentPlan) -> laravel::Result<Redirect> {
    user.authorize(InstallmentPlanPolicy::delete, &installment_plan).await?;

    installment_plan.delete().await?;

    inertia::flash("toast", "Compra a cuotas eliminada.")?;

    Ok(Redirect::back())
}
