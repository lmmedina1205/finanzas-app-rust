use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{Card, Category, User};
use crate::recurring;

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user: Option<User> = request.user().await?;

        // Repeating movements are recorded on the next visit, before the page reads them...
        if let Some(user) = &user {
            recurring::record_due(user).await?;
        }

        // The new-movement button is on every page, so what its form offers is shared...
        let payment_cards = match &user {
            Some(user) => Card::owned_by(user).await?,
            None => Vec::new(),
        };
        let categories = match &user {
            Some(user) => Category::of(user).await?,
            None => Vec::new(),
        };

        Ok(props! {
            categories => categories,
            paymentCards => payment_cards,
            auth => json!({ "user": user }),
            name => laravel::config().app.name.clone(),
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
