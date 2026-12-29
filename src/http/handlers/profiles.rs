use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;

use crate::models::User;

#[laravel::input]
#[validate(authenticated)]
pub struct ProfileForm {
    #[validate(required.message("Escribe tu nombre."), max_length(255))]
    name: String,
    #[transform(lowercase)]
    #[validate(
        required.message("Escribe tu correo."),
        email.message("Escribe un correo válido."),
        unique(User::email, ignore = user).message("Ese correo ya está registrado."),
    )]
    email: String,
    #[validate(max_length(30).message("El teléfono es demasiado largo."))]
    phone: Option<String>,
}

pub async fn show() -> Page {
    inertia::render("Profile/Show", props! {})
}

pub async fn update(user: Authenticated<User>, Valid(form): Valid<ProfileForm>) -> laravel::Result<Redirect> {
    let Some(mut user) = User::find(user.id).await? else {
        laravel::abort!(404);
    };
    let phone = form
        .phone
        .map(|phone| phone.trim().to_string())
        .filter(|phone| !phone.is_empty());

    update!(user {
        name: form.name,
        email: form.email,
        phone,
    })
    .await?;

    inertia::flash("toast", "Datos guardados.")?;

    Ok(Redirect::back())
}
