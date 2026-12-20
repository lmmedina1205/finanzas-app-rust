use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::User;

#[laravel::input]
#[validate(authenticated)]
pub struct PasswordForm {
    #[validate(
        required.message("Escribe tu contraseña actual."),
        current_password.message("La contraseña actual no es correcta."),
    )]
    current_password: Password,
    #[validate(
        required.message("Escribe la contraseña nueva."),
        password.message("La contraseña debe tener al menos 8 caracteres."),
        confirmed.message("Las contraseñas no coinciden."),
    )]
    password: Password,
}

pub async fn edit() -> Page {
    inertia::render("Auth/Password", props! {})
}

pub async fn update(auth: Auth<User>, Valid(form): Valid<PasswordForm>) -> laravel::Result<Redirect> {
    // Also signs out every other device...
    auth.update_password(&form.password).await?;

    inertia::flash("toast", "Contraseña cambiada.")?;

    Ok(Redirect::back())
}
