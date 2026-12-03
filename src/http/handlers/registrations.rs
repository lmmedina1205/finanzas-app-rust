use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::User;

#[laravel::input]
#[validate(anyone)]
pub struct SignUp {
    #[validate(required.message("Escribe tu nombre."), max_length(255))]
    name: String,
    #[transform(lowercase)]
    #[validate(
        required.message("Escribe tu correo."),
        email.message("Escribe un correo válido."),
        unique(User::email).message("Ese correo ya está registrado."),
    )]
    email: String,
    #[validate(
        required.message("Escribe una contraseña."),
        password.message("La contraseña debe tener al menos 8 caracteres."),
        confirmed.message("Las contraseñas no coinciden."),
    )]
    password: Password,
}

pub async fn create() -> laravel::Result<Page> {
    ensure_open().await?;

    Ok(inertia::render("Auth/Register", props! {}))
}

pub async fn store(auth: Auth<User>, Valid(form): Valid<SignUp>) -> laravel::Result<Redirect> {
    ensure_open().await?;

    let user = create!(User {
        name: &form.name,
        email: &form.email,
        password: &form.password,
    })
    .await?;

    auth.login(&user).await?;

    Ok(Redirect::to("/"))
}

/// A personal app: only its first account can be registered.
async fn ensure_open() -> laravel::Result<()> {
    if User::query().exists().await? {
        laravel::abort!(404);
    }

    Ok(())
}
