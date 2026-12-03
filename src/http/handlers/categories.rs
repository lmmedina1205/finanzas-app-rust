use laravel::auth::Authenticated;
use laravel::db;
use laravel::inertia::{self, Page};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::str;
use laravel::validation::invalid;

use crate::models::{Budget, Category, CategoryPolicy, InstallmentPlan, Kind, Recurring, Transaction, User};

#[laravel::input]
#[validate(authenticated)]
pub struct CategoryForm {
    #[validate(required.message("Ponle un nombre."), max_length(30))]
    name: String,
    /// Fixed once the category exists.
    kind: Option<Kind>,
    #[validate(regex(r"\A#[0-9a-fA-F]{6}\z").message("Elige un color."))]
    color: String,
    #[validate(regex(r"\A[a-z_]{1,30}\z").message("Elige un icono."))]
    icon: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct Removal {
    /// Where the movements of a category in use go.
    move_to: Option<String>,
}

pub async fn index() -> Page {
    // The categories themselves are shared with every page...
    inertia::render("Categories/Index", inertia::props! {})
}

pub async fn store(user: Authenticated<User>, Valid(form): Valid<CategoryForm>) -> laravel::Result<Redirect> {
    let Some(kind) = form.kind else {
        invalid!(kind => "Indica si es de gastos o de ingresos.");
    };
    ensure_name_is_free(&user, &form.name, kind, None).await?;

    create!(Category {
        user_id: user.id,
        key: str::uuid().to_string(),
        name: form.name,
        kind,
        color: form.color,
        icon: form.icon,
    })
    .await?;

    inertia::flash("toast", "Categoría creada.")?;

    Ok(Redirect::back())
}

pub async fn update(
    user: Authenticated<User>,
    mut category: Category,
    Valid(form): Valid<CategoryForm>,
) -> laravel::Result<Redirect> {
    user.authorize(CategoryPolicy::update, &category).await?;
    ensure_name_is_free(&user, &form.name, category.kind, Some(category.id)).await?;

    update!(category {
        name: form.name,
        color: form.color,
        icon: form.icon,
    })
    .await?;

    inertia::flash("toast", "Categoría actualizada.")?;

    Ok(Redirect::back())
}

pub async fn destroy(
    user: Authenticated<User>,
    category: Category,
    Valid(removal): Valid<Removal>,
) -> laravel::Result<Redirect> {
    user.authorize(CategoryPolicy::delete, &category).await?;

    let others: Vec<_> = Category::of(&user)
        .await?
        .into_iter()
        .filter(|other| other.kind == category.kind && other.id != category.id)
        .collect();
    if others.is_empty() {
        invalid!(move_to => "Necesitas al menos una categoría de este tipo.");
    }

    let key = category.key.clone();
    let movements =
        || Transaction::query().filter(Transaction::owned_by(&user) & Transaction::category.eq(key.clone()));
    let plans = || {
        InstallmentPlan::query()
            .filter(InstallmentPlan::user_id.eq(user.id) & InstallmentPlan::category.eq(key.clone()))
    };
    let budgets = || Budget::query().filter(Budget::user_id.eq(user.id) & Budget::category.eq(key.clone()));

    let repeating = || Recurring::query().filter(Recurring::user_id.eq(user.id) & Recurring::category.eq(key.clone()));

    let in_use = movements().exists().await?
        || plans().exists().await?
        || budgets().exists().await?
        || repeating().exists().await?;
    let target = removal
        .move_to
        .as_deref()
        .and_then(|key| others.iter().find(|other| other.key == key));
    if in_use && target.is_none() {
        invalid!(move_to => "Tiene movimientos: elige a qué categoría pasarlos.");
    }

    db::transaction(async |_| {
        if let Some(target) = target {
            update!(movements() { category: target.key.clone() }).await?;
            update!(plans() { category: target.key.clone() }).await?;
            update!(repeating() { category: target.key.clone() }).await?;

            // A category has one budget, so the target keeps its own if it has one...
            let taken = Budget::query()
                .filter(Budget::user_id.eq(user.id) & Budget::category.eq(target.key.clone()))
                .exists()
                .await?;
            if taken {
                budgets().delete().await?;
            } else {
                update!(budgets() { category: target.key.clone() }).await?;
            }
        }

        category.delete().await?;

        Ok(())
    })
    .await?;

    inertia::flash("toast", "Categoría eliminada.")?;

    Ok(Redirect::back())
}

async fn ensure_name_is_free(user: &User, name: &str, kind: Kind, except: Option<i64>) -> laravel::Result<()> {
    let taken = Category::of(user).await?.iter().any(|category| {
        category.kind == kind && Some(category.id) != except && category.name.to_lowercase() == name.to_lowercase()
    });
    if taken {
        invalid!(name => "Ya tienes una categoría con ese nombre.");
    }

    Ok(())
}
