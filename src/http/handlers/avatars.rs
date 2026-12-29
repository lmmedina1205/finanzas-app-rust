use laravel::auth::Authenticated;
use laravel::http::{File, UploadedFile};
use laravel::inertia;
use laravel::model::update;
use laravel::prelude::*;
use laravel::storage;

use crate::models::User;

#[laravel::input]
#[validate(authenticated)]
pub struct AvatarForm {
    #[validate(
        required.message("Elige una foto."),
        image.message("La foto debe ser JPG, PNG, GIF o WebP."),
        max_kilobytes(2048).message("La foto pesa más de 2 MB."),
    )]
    photo: UploadedFile,
}

/// The photo is private: only its owner is served the file.
pub async fn show(user: Authenticated<User>) -> laravel::Result<File> {
    let Some(path) = &user.avatar else {
        laravel::abort!(404);
    };

    Ok(File::new(format!("storage/app/private/{path}")))
}

pub async fn store(user: Authenticated<User>, Valid(form): Valid<AvatarForm>) -> laravel::Result<Redirect> {
    let avatar = form.photo.store("avatars").await?;
    let old = user.avatar.clone();
    let Some(mut user) = User::find(user.id).await? else {
        laravel::abort!(404);
    };

    update!(user { avatar: Some(avatar) }).await?;
    if let Some(old) = old {
        storage::delete(&old).await?;
    }

    inertia::flash("toast", "Foto actualizada.")?;

    Ok(Redirect::back())
}

pub async fn destroy(user: Authenticated<User>) -> laravel::Result<Redirect> {
    let Some(mut user) = User::find(user.id).await? else {
        laravel::abort!(404);
    };

    if let Some(old) = user.avatar.clone() {
        update!(user { avatar: None::<String> }).await?;
        storage::delete(&old).await?;
    }

    inertia::flash("toast", "Foto eliminada.")?;

    Ok(Redirect::back())
}
