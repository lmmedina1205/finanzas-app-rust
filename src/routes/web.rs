use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{
    budgets, card_payments, card_top_ups, cards, dashboard, goal_contributions, goals, installment_plans,
    registrations, sessions, transactions,
};

pub fn routes(route: &mut Router) {
    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", sessions::create);
        route.post("/login", sessions::store);
        route.get("/register", registrations::create);
        route.post("/register", registrations::store);
    });

    route.middleware(Authenticate).group(|route| {
        route.get("/", dashboard::show);
        route.post("/logout", sessions::destroy);

        route.get("/transactions", transactions::index);
        route.post("/transactions", transactions::store);
        route.put("/transactions/{transaction}", transactions::update);
        route.delete("/transactions/{transaction}", transactions::destroy);

        route.get("/cards", cards::index);
        route.post("/cards", cards::store);
        route.put("/cards/{card}", cards::update);
        route.delete("/cards/{card}", cards::destroy);

        route.post("/cards/{card}/payments", card_payments::store);
        route.delete("/card-payments/{card_payment}", card_payments::destroy);

        route.post("/cards/{card}/top-ups", card_top_ups::store);
        route.delete("/card-top-ups/{card_top_up}", card_top_ups::destroy);

        route.get("/goals", goals::index);
        route.post("/goals", goals::store);
        route.put("/goals/{goal}", goals::update);
        route.delete("/goals/{goal}", goals::destroy);
        route.post("/goals/{goal}/contributions", goal_contributions::store);

        route.delete("/installment-plans/{installment_plan}", installment_plans::destroy);

        route.get("/budgets", budgets::index);
        route.post("/budgets", budgets::store);
        route.delete("/budgets/{budget}", budgets::destroy);
    });

    route.fallback(async || laravel::abort(404));
}
