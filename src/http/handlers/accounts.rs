use laravel::auth::{Auth, Authenticated};
use laravel::hash::Password;
use laravel::prelude::*;
use laravel::storage;

use crate::http::handlers::data_resets;
use crate::models::{Category, User};

#[laravel::input]
#[validate(authenticated)]
pub struct AccountDeletion {
    #[validate(
        required.message("Escribe tu contraseña para confirmar."),
        current_password.message("La contraseña no es correcta."),
    )]
    current_password: Password,
}

/// Removes the account with everything in it; the app then accepts a new first account.
pub async fn destroy(
    auth: Auth<User>,
    user: Authenticated<User>,
    Valid(_form): Valid<AccountDeletion>,
) -> laravel::Result<Redirect> {
    data_resets::wipe(&user).await?;
    Category::query().filter(Category::user_id.eq(user.id)).delete().await?;
    if let Some(avatar) = &user.avatar {
        storage::delete(avatar).await?;
    }

    auth.logout().await?;
    User::query().filter(User::id.eq(user.id)).delete().await?;

    Ok(Redirect::to("/login"))
}
