use app::models::CardPayment;
use app::models::Method;
use app::models::{Bank, Budget, Card, CardKind, Currency, Franchise, Goal, InstallmentPlan, Kind, Transaction, User};
use app::money::{parse_cents, schedule, usd_to_cop};
use laravel::http::client::{self, Attachment};
use laravel::model::create;
use laravel::testing::prelude::*;
use laravel::time::civil::{Date, date};

async fn user() -> laravel::Result<User> {
    User::factory().create().await
}

fn expense_form(amount: &str) -> [(&str, &str); 6] {
    [
        ("currency", "cop"),
        ("kind", "expense"),
        ("category", "food"),
        ("amount", amount),
        ("description", "Mercado"),
        ("occurred_on", "2026-12-01"),
    ]
}

#[test]
fn amounts_are_parsed_into_cents() {
    assert_eq!(parse_cents("12"), Some(1200));
    assert_eq!(parse_cents("12,5"), Some(1250));
    assert_eq!(parse_cents("0.07"), Some(7));
    assert_eq!(parse_cents("1.500.000"), Some(150_000_000));
    assert_eq!(parse_cents("50.000"), Some(5_000_000));
    assert_eq!(parse_cents("1.500,50"), Some(150_050));
    assert_eq!(parse_cents("0"), Some(0));
    assert_eq!(parse_cents("-3"), None);
    assert_eq!(parse_cents("1,234"), None);
    assert_eq!(parse_cents("1.50,5"), None);
    assert_eq!(usd_to_cop(1050, 400_050), Some(4_200_525));
}

#[laravel::test]
async fn guests_are_sent_to_login(app: Application) {
    app.get("/").await.assert_redirect_to("/login");
    app.get("/login").await.assert_ok();
    app.get("/register").await.assert_ok();
}

#[laravel::test]
async fn visitors_can_register(app: Application) {
    app.post("/register")
        .form([
            ("name", "Ana"),
            ("email", "ana@example.com"),
            ("password", "secreto-123"),
            ("password_confirmation", "secreto-123"),
        ])
        .await
        .assert_redirect_to("/")
        .assert_authenticated();
}

#[laravel::test]
async fn users_record_expenses_and_see_them_on_the_dashboard(app: Application) -> laravel::Result<()> {
    let user = user().await?;

    app.post("/transactions")
        .acting_as(&user)
        .form(expense_form("45,90"))
        .await
        .assert_redirect_to("/");
    app.post("/budgets")
        .acting_as(&user)
        .form([("category", "food"), ("amount", "100")])
        .await;
    app.post("/budgets")
        .acting_as(&user)
        .form([("category", "food"), ("amount", "200")])
        .await;

    assert_eq!(Budget::query().count().await?, 1);

    app.get("/?month=2026-12")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Dashboard")
        .equals("own_money", -4590)
        .equals("totals.expense", 4590)
        .has_count("history", 6)
        .equals("history.5.month", "2026-12")
        .equals("history.5.expense", 4590)
        .equals("history.4.expense", 0)
        .equals("spending.0.limit", 20000);

    app.get("/transactions?kind=expense").acting_as(&user).await.assert_ok();
    app.get("/budgets").acting_as(&user).await.assert_ok();

    Ok(())
}

#[laravel::test]
async fn users_cannot_touch_other_peoples_transactions(app: Application) -> laravel::Result<()> {
    let owner = user().await?;
    let intruder = user().await?;
    let transaction = create!(Transaction {
        user_id: owner.id,
        kind: Kind::Expense,
        category: "food",
        amount_cents: 100,
        currency: Currency::Cop,
        description: "Café",
        card_id: None::<i64>,
        installment_plan_id: None::<i64>,
        installment_number: None::<i32>,
        occurred_on: laravel::time::today(),
    })
    .await?;

    app.delete(format!("/transactions/{}", transaction.id))
        .acting_as(&intruder)
        .await
        .assert_not_found();

    assert_eq!(Transaction::query().count().await?, 1);

    Ok(())
}

#[laravel::test]
async fn dollar_expenses_are_stored_in_pesos(app: Application) -> laravel::Result<()> {
    let _http = client::fake().with("datos.gov.co/*", 503);
    let user = user().await?;
    let mut form = vec![
        ("kind", "expense"),
        ("category", "leisure"),
        ("amount", "10,50"),
        ("currency", "usd"),
        ("description", "Suscripción"),
        ("occurred_on", "2026-12-01"),
    ];

    app.post("/transactions").acting_as(&user).form(form.clone()).await;
    assert_eq!(Transaction::query().count().await?, 0);

    form.push(("exchange_rate", "4.000"));
    app.post("/transactions").acting_as(&user).form(form).await;

    let transaction = Transaction::query()
        .get()
        .await?
        .into_iter()
        .next()
        .expect("a saved expense");
    assert_eq!(transaction.amount_cents, 4_200_000);
    assert_eq!(transaction.usd_cents, Some(1050));
    assert_eq!(transaction.currency, Currency::Usd);

    Ok(())
}

#[laravel::test]
async fn users_manage_only_their_own_cards(app: Application) -> laravel::Result<()> {
    let owner = user().await?;
    let intruder = user().await?;
    let form = |last_four| {
        [
            ("kind", "credit"),
            ("name", "La de las compras"),
            ("franchise", "american_express"),
            ("last_four", last_four),
            ("available", "1.500.000"),
            ("expiry_month", "2"),
            ("expiry_year", "2028"),
            ("fee_ends_on", ""),
            ("bank", "bancolombia"),
            ("cutoff_day", "15"),
            ("payment_day", "3"),
        ]
    };

    app.post("/cards").acting_as(&owner).form(form("12345")).await;
    assert_eq!(Card::query().count().await?, 0);

    app.post("/cards").acting_as(&owner).form(form("0042")).await;
    let card = Card::query().get().await?.into_iter().next().expect("a saved card");
    assert_eq!(card.kind, CardKind::Credit);
    assert_eq!(card.name.as_deref(), Some("La de las compras"));
    assert_eq!(card.franchise, Franchise::AmericanExpress);
    assert_eq!(card.last_four, "0042");
    assert_eq!(card.available_cents, 150_000_000);
    assert_eq!(card.expires_on.to_string(), "2028-02-29");

    app.get("/cards")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Cards/Index");
    app.delete(format!("/cards/{}", card.id))
        .acting_as(&intruder)
        .await
        .assert_not_found();
    assert_eq!(Card::query().count().await?, 1);

    Ok(())
}

#[laravel::test]
async fn interest_free_purchases_become_fixed_monthly_charges(app: Application) -> laravel::Result<()> {
    app.travel_to("2026-12-02T12:00:00Z".parse::<laravel::time::Timestamp>()?);
    let user = user().await?;
    let card = create!(Card {
        user_id: user.id,
        kind: CardKind::Credit,
        franchise: Franchise::Visa,
        last_four: "1234",
        available_cents: 0,
        expires_on: date(2030, 1, 31),
        fee_ends_on: None::<Date>,
        bank: None::<Bank>,
        cutoff_day: None::<i32>,
        payment_day: None::<i32>,
        name: None::<String>,
    })
    .await?;
    let card_id = card.id.to_string();

    app.post("/transactions")
        .acting_as(&user)
        .form([
            ("kind", "expense"),
            ("category", "other"),
            ("amount", "100.000"),
            ("currency", "cop"),
            ("description", "Mercado Libre"),
            ("occurred_on", "2026-12-01"),
            ("card_id", card_id.as_str()),
            ("installments", "3"),
            ("interest", "free"),
            ("first_charge_on", "2026-12-31"),
        ])
        .await;

    let charges = Transaction::query().order_by(Transaction::id.asc()).get().await?;
    let amounts: Vec<_> = charges.iter().map(|charge| charge.amount_cents).collect();
    let dates: Vec<_> = charges.iter().map(|charge| charge.occurred_on.to_string()).collect();
    assert_eq!(amounts, [3_333_334, 3_333_333, 3_333_333]);
    assert_eq!(dates, ["2026-12-31", "2027-01-31", "2027-02-28"]);

    app.get("/")
        .acting_as(&user)
        .await
        .assert_inertia()
        // The whole purchase uses the card's funds at once, not just the first instalment.
        .equals("credit_available", -10_000_000)
        .equals("cash", 0)
        .equals("funds.0.used_cents", 10_000_000)
        .equals("spending.0.fixed", 3_333_334);
    app.get("/budgets")
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("purchases.0.remaining_cents", 10_000_000)
        .equals("months.1.charges.0.amount_cents", 3_333_333);

    let plan = InstallmentPlan::query()
        .get()
        .await?
        .into_iter()
        .next()
        .expect("a plan");
    app.delete(format!("/installment-plans/{}", plan.id))
        .acting_as(&user)
        .await;
    assert_eq!(Transaction::query().count().await?, 0);

    Ok(())
}

#[laravel::test]
async fn interest_bearing_purchases_must_state_how_interest_is_charged(app: Application) -> laravel::Result<()> {
    app.travel_to("2026-12-02T12:00:00Z".parse::<laravel::time::Timestamp>()?);
    let user = user().await?;
    let card = create!(Card {
        user_id: user.id,
        kind: CardKind::Credit,
        franchise: Franchise::Visa,
        last_four: "1234",
        available_cents: 0,
        expires_on: date(2030, 1, 31),
        fee_ends_on: None::<Date>,
        bank: None::<Bank>,
        cutoff_day: None::<i32>,
        payment_day: None::<i32>,
        name: None::<String>,
    })
    .await?;
    let card_id = card.id.to_string();

    let mut form = vec![
        ("kind", "expense"),
        ("category", "other"),
        ("amount", "1.200.000"),
        ("currency", "cop"),
        ("description", "Televisor"),
        ("occurred_on", "2026-12-01"),
        ("card_id", card_id.as_str()),
        ("installments", "3"),
    ];

    app.post("/transactions").acting_as(&user).form(form.clone()).await;
    assert_eq!(Transaction::query().count().await?, 0);

    form.extend([
        ("interest", "charged"),
        ("annual_rate", "26,82"),
        ("method", "fixed_capital"),
    ]);
    app.post("/transactions").acting_as(&user).form(form).await;

    let charges = Transaction::query().order_by(Transaction::id.asc()).get().await?;
    let capital: i64 = charges
        .iter()
        .map(|charge| charge.amount_cents - charge.interest_cents)
        .sum();
    assert_eq!(capital, 120_000_000);
    assert!(charges.iter().all(|charge| charge.interest_cents > 0));

    Ok(())
}

#[laravel::test]
async fn users_save_towards_long_term_goals(app: Application) -> laravel::Result<()> {
    let user = user().await?;

    app.post("/goals")
        .acting_as(&user)
        .form([
            ("name", "Casa"),
            ("target", "50.000.000"),
            ("saved", ""),
            ("target_date", "2030-06-01"),
        ])
        .await;
    let goal = Goal::query().get().await?.into_iter().next().expect("a goal");

    app.post(format!("/goals/{}/contributions", goal.id))
        .acting_as(&user)
        .form([("amount", "200.000")])
        .await;

    app.get("/goals")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Goals/Index")
        .equals("goals.0.saved_cents", 20_000_000);

    Ok(())
}

#[test]
fn interest_is_charged_on_the_outstanding_balance() {
    // 26.82 % effective annual is about 2 % a month...
    let amounts = |method| {
        schedule(120_000_000, 3, Some((2682, method)))
            .iter()
            .map(|charge| (charge.amount_cents, charge.interest_cents))
            .collect::<Vec<_>>()
    };

    let shrinking = amounts(Method::FixedCapital);
    assert_eq!(shrinking[0].0 - shrinking[0].1, 40_000_000);
    assert!((shrinking[0].1 - 2_400_000).abs() < 2_000);
    assert!(shrinking[0].0 > shrinking[1].0 && shrinking[1].0 > shrinking[2].0);

    let level = amounts(Method::FixedPayment);
    assert!((level[0].0 - level[2].0).abs() <= 5);
    let capital: i64 = level.iter().map(|(amount, interest)| amount - interest).sum();
    assert_eq!(capital, 120_000_000);
}

#[laravel::test]
async fn purchases_after_the_cutoff_are_paid_a_month_later(app: Application) -> laravel::Result<()> {
    app.travel_to("2026-12-10T12:00:00Z".parse::<laravel::time::Timestamp>()?);
    let http = client::fake().with(
        "datos.gov.co/*",
        json!([{
            "fecha_corte": "2026-11-20T00:00:00.000",
            "nombre_entidad": "Bancolombia",
            "plazo_de_cr_dito": "Consumos entre 2 y 6 meses",
            "tasa": "26.82",
        }]),
    );
    let user = user().await?;
    let card = create!(Card {
        user_id: user.id,
        kind: CardKind::Credit,
        franchise: Franchise::Visa,
        last_four: "1234",
        available_cents: 0,
        expires_on: date(2030, 1, 31),
        fee_ends_on: None::<Date>,
        bank: Some(Bank::Bancolombia),
        cutoff_day: Some(15),
        payment_day: Some(3),
        name: None::<String>,
    })
    .await?;

    let cycle = |day| {
        card.statement_for(day)
            .map(|statement| (statement.cutoff_on, statement.due_on))
    };
    assert_eq!(cycle(date(2026, 12, 15)), Some((date(2026, 12, 15), date(2027, 1, 3))));
    assert_eq!(cycle(date(2026, 12, 16)), Some((date(2027, 1, 15), date(2027, 2, 3))));
    let mut end_of_month = card.clone();
    end_of_month.cutoff_day = Some(30);
    end_of_month.payment_day = Some(18);
    let february = end_of_month.statement_for(date(2027, 2, 10)).expect("a statement");
    assert_eq!(
        (february.cutoff_on, february.due_on),
        (date(2027, 2, 28), date(2027, 3, 18))
    );

    // The rate is left blank, so the bank's published average applies.
    let card_id = card.id.to_string();
    app.post("/transactions")
        .acting_as(&user)
        .form([
            ("kind", "expense"),
            ("category", "other"),
            ("amount", "1.200.000"),
            ("currency", "cop"),
            ("description", "Nevera"),
            ("occurred_on", "2026-12-16"),
            ("card_id", card_id.as_str()),
            ("installments", "3"),
            ("interest", "charged"),
            ("annual_rate", ""),
            ("method", "fixed_capital"),
        ])
        .await;
    http.assert_sent_count(2);

    let plan = InstallmentPlan::query()
        .get()
        .await?
        .into_iter()
        .next()
        .expect("a plan");
    assert_eq!(plan.annual_rate_bp, Some(2682));
    let charges = Transaction::query().order_by(Transaction::id.asc()).get().await?;
    let dates: Vec<_> = charges.iter().map(|charge| charge.occurred_on).collect();
    assert_eq!(dates, [date(2027, 1, 15), date(2027, 2, 15), date(2027, 3, 15)]);

    app.get("/cards")
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("payments.0.due_on", "2027-02-03");

    Ok(())
}

#[laravel::test]
async fn paying_the_card_frees_its_limit(app: Application) -> laravel::Result<()> {
    app.travel_to("2026-12-03T12:00:00Z".parse::<laravel::time::Timestamp>()?);
    let user = user().await?;
    let card = create!(Card {
        user_id: user.id,
        kind: CardKind::Credit,
        franchise: Franchise::Visa,
        last_four: "1234",
        available_cents: 1_000_000,
        expires_on: date(2030, 1, 31),
        fee_ends_on: None::<Date>,
        bank: Some(Bank::Bancolombia),
        cutoff_day: Some(15),
        payment_day: Some(3),
        name: None::<String>,
    })
    .await?;
    create!(Transaction {
        user_id: user.id,
        kind: Kind::Expense,
        category: "food",
        amount_cents: 400_000,
        currency: Currency::Cop,
        description: "Mercado",
        occurred_on: date(2026, 12, 1),
        card_id: Some(card.id),
        installment_plan_id: None::<i64>,
        installment_number: None::<i32>,
    })
    .await?;
    let url = format!("/cards/{}/payments", card.id);
    let pay = |amount| [("amount", amount), ("paid_on", "2026-12-03"), ("source", "external")];

    app.post(url.clone()).acting_as(&user).form(pay("5.000")).await;
    assert_eq!(CardPayment::query().count().await?, 0);

    app.post(url).acting_as(&user).form(pay("1.000")).await;
    app.get("/")
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("funds.0.used_cents", 300_000)
        .equals("credit_available", 700_000)
        .equals("payments.0.total_cents", 300_000);

    Ok(())
}

#[laravel::test]
async fn rechargeable_cards_can_be_topped_up(app: Application) -> laravel::Result<()> {
    app.travel_to("2026-12-02T12:00:00Z".parse::<laravel::time::Timestamp>()?);
    let user = user().await?;
    app.post("/cards")
        .acting_as(&user)
        .form([
            ("kind", "debit"),
            ("bank", "nequi"),
            ("franchise", "visa"),
            ("last_four", "9876"),
            ("available", "0"),
            ("expiry_month", "5"),
            ("expiry_year", "2030"),
        ])
        .await;
    let card = Card::query().get().await?.into_iter().next().expect("a saved card");
    assert_eq!(card.bank, Some(Bank::Nequi));

    app.post(format!("/cards/{}/top-ups", card.id))
        .acting_as(&user)
        .form([
            ("amount", "50.000"),
            ("topped_up_on", "2026-12-02"),
            ("source", "external"),
        ])
        .await;

    app.get("/")
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("funds.0.remaining_cents", 5_000_000)
        .equals("own_money", 5_000_000);

    Ok(())
}

#[laravel::test]
async fn today_is_the_date_in_colombia(app: Application) -> laravel::Result<()> {
    app.travel_to("2026-12-02T02:00:00Z".parse::<laravel::time::Timestamp>()?);
    assert_eq!(app::clock::today(), date(2026, 12, 1));

    Ok(())
}

#[laravel::test]
async fn registration_closes_after_the_first_account(app: Application) -> laravel::Result<()> {
    user().await?;

    app.get("/register").await.assert_not_found();
    app.post("/register")
        .form([
            ("name", "Otra"),
            ("email", "otra@example.com"),
            ("password", "secreto-123"),
            ("password_confirmation", "secreto-123"),
        ])
        .await
        .assert_not_found();
    assert_eq!(User::query().count().await?, 1);

    Ok(())
}

#[laravel::test]
async fn debts_are_paid_off_in_parts(app: Application) -> laravel::Result<()> {
    let user = user().await?;
    app.post("/debts")
        .acting_as(&user)
        .form([
            ("direction", "owed_to_me"),
            ("person", "Carlos"),
            ("amount", "100.000"),
            ("borrowed_on", "2026-12-01"),
        ])
        .await;
    let debt = app::models::Debt::query()
        .get()
        .await?
        .into_iter()
        .next()
        .expect("a debt");
    let url = format!("/debts/{}/payments", debt.id);

    app.post(url.clone())
        .acting_as(&user)
        .form([("amount", "40.000")])
        .await;
    app.post(url).acting_as(&user).form([("amount", "90.000")]).await;

    app.get("/debts")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Debts/Index")
        .equals("debts.0.remaining_cents", 6_000_000);

    Ok(())
}

#[laravel::test]
async fn the_simulator_adds_interest_and_fees(app: Application) -> laravel::Result<()> {
    let user = user().await?;

    app.get("/simulator?kind=loan&amount=1.000.000&months=1&rate=2&period=monthly&fee=10.000")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Simulator")
        .satisfies("outcome.interest_cents", |cents: i64| (cents - 2_000_000).abs() < 1_000)
        .equals("outcome.fee_cents", 1_000_000);

    Ok(())
}

#[laravel::test]
async fn cards_with_history_cannot_be_deleted(app: Application) -> laravel::Result<()> {
    let user = user().await?;
    app.post("/cards")
        .acting_as(&user)
        .form([
            ("kind", "debit"),
            ("bank", "nequi"),
            ("franchise", "visa"),
            ("last_four", "1111"),
            ("available", "100.000"),
            ("expiry_month", "5"),
            ("expiry_year", "2030"),
        ])
        .await;
    let card = Card::query().get().await?.into_iter().next().expect("a card");
    create!(Transaction {
        user_id: user.id,
        kind: Kind::Expense,
        category: "food",
        amount_cents: 100,
        currency: Currency::Cop,
        description: "Café",
        occurred_on: date(2026, 12, 1),
        card_id: Some(card.id),
        installment_plan_id: None::<i64>,
        installment_number: None::<i32>,
    })
    .await?;

    app.delete(format!("/cards/{}", card.id)).acting_as(&user).await;
    assert_eq!(Card::query().count().await?, 1);

    Ok(())
}

#[laravel::test]
async fn dollar_purchases_default_to_the_official_rate(app: Application) -> laravel::Result<()> {
    let _http = client::fake().with(
        "datos.gov.co/resource/32sa-8pi3.json*",
        json!([
            { "valor": "3500.50", "vigenciadesde": "2026-12-01T00:00:00.000" },
            { "valor": "3490.00", "vigenciadesde": "2026-11-28T00:00:00.000" },
        ]),
    );
    let user = user().await?;

    app.get("/exchange-rate?date=2026-12-01")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json(json!({ "rate_cents": 350_050, "valid_from": "2026-12-01", "previous_cents": 349_000 }));
    app.post("/transactions")
        .acting_as(&user)
        .form([
            ("kind", "expense"),
            ("category", "leisure"),
            ("amount", "10"),
            ("currency", "usd"),
            ("description", "Juego"),
            ("occurred_on", "2026-12-01"),
        ])
        .await;
    let saved = Transaction::query()
        .get()
        .await?
        .into_iter()
        .next()
        .expect("a purchase");
    assert_eq!(saved.amount_cents, 3_500_500);
    assert_eq!(saved.purchased_on, Some(date(2026, 12, 1)));

    app.get(
        "/purchase-preview?cutoff_day=15&payment_day=3&purchased_on=2026-12-16&amount=300&installments=3&charged=false",
    )
    .acting_as(&user)
    .await
    .assert_ok()
    .assert_json(json!({
        "statement": { "cutoff_on": "2027-01-15", "due_on": "2027-02-03" },
        "first_cents": 10_000,
        "last_cents": 10_000,
        "interest_cents": 0,
        "average_bp": null,
    }));

    Ok(())
}

#[laravel::test]
async fn categories_can_be_changed_and_removed_without_losing_movements(app: Application) -> laravel::Result<()> {
    let user = user().await?;
    app.post("/categories")
        .acting_as(&user)
        .form([
            ("name", "Mascotas"),
            ("kind", "expense"),
            ("color", "#ff0000"),
            ("icon", "paw"),
        ])
        .await;
    let pets = app::models::Category::of(&user)
        .await?
        .into_iter()
        .find(|category| category.name == "Mascotas")
        .expect("the new category");

    app.post("/transactions")
        .acting_as(&user)
        .form([
            ("kind", "expense"),
            ("category", pets.key.as_str()),
            ("amount", "20.000"),
            ("currency", "cop"),
            ("description", "Concentrado"),
            ("occurred_on", "2026-12-01"),
        ])
        .await;
    app.get("/reports?from=2026-11&to=2026-12")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Reports")
        .equals("totals.0.category", pets.key.clone())
        .equals("totals.0.total", 2_000_000)
        .equals("months.1.total", 2_000_000);

    let url = format!("/categories/{}", pets.id);
    app.put(url.clone())
        .acting_as(&user)
        .form([("name", "Perro"), ("color", "#00ff00"), ("icon", "dog")])
        .await;
    app.delete(url.clone()).acting_as(&user).await;
    assert!(
        app::models::Category::of(&user)
            .await?
            .iter()
            .any(|category| category.name == "Perro" && category.icon == "dog")
    );

    app.delete(url).acting_as(&user).form([("move_to", "other")]).await;
    assert!(
        app::models::Category::of(&user)
            .await?
            .iter()
            .all(|category| category.id != pets.id)
    );
    let moved = Transaction::query()
        .get()
        .await?
        .into_iter()
        .next()
        .expect("the movement");
    assert_eq!(moved.category, "other");

    Ok(())
}

#[laravel::test]
async fn repeating_movements_are_recorded_once_when_due(app: Application) -> laravel::Result<()> {
    app.travel_to("2026-12-02T12:00:00Z".parse::<laravel::time::Timestamp>()?);
    let user = user().await?;
    let add = |kind, category, amount, next_on| {
        [
            ("kind", kind),
            ("category", category),
            ("description", "Fijo"),
            ("amount", amount),
            ("next_on", next_on),
        ]
    };
    app.post("/recurring")
        .acting_as(&user)
        .form(add("income", "salary", "3.000.000", "2026-12-30"))
        .await;
    app.post("/recurring")
        .acting_as(&user)
        .form(add("expense", "housing", "1.000.000", "2026-12-05"))
        .await;

    app.get("/")
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("free.income_cents", 300_000_000)
        .equals("free.fixed_cents", 100_000_000)
        .equals("free.free_cents", 200_000_000)
        .equals("free.days_left", 30);
    assert_eq!(Transaction::query().count().await?, 0);

    app.travel_to("2027-02-10T12:00:00Z".parse::<laravel::time::Timestamp>()?);
    app.get("/").acting_as(&user).await.assert_ok();
    app.get("/").acting_as(&user).await.assert_ok();

    let dates: Vec<_> = Transaction::query()
        .order_by(Transaction::occurred_on.asc())
        .get()
        .await?
        .iter()
        .map(|movement| movement.occurred_on)
        .collect();
    assert_eq!(
        dates,
        [
            date(2026, 12, 5),
            date(2026, 12, 30),
            date(2027, 1, 5),
            date(2027, 1, 30),
            date(2027, 2, 5)
        ]
    );

    Ok(())
}

#[laravel::test]
async fn the_password_changes_only_with_the_current_one(app: Application) -> laravel::Result<()> {
    let user = create!(User {
        name: "Ana",
        email: "ana@example.com",
        password: "anterior-123",
    })
    .await?;
    let form = |current| {
        [
            ("current_password", current),
            ("password", "nueva-clave-456"),
            ("password_confirmation", "nueva-clave-456"),
        ]
    };
    let login = |password| [("email", "ana@example.com"), ("password", password)];

    app.get("/profile").await.assert_redirect_to("/login");
    app.put("/password").acting_as(&user).form(form("equivocada")).await;
    app.post("/login").form(login("nueva-clave-456")).await.assert_guest();

    app.put("/password").acting_as(&user).form(form("anterior-123")).await;
    app.post("/login")
        .form(login("nueva-clave-456"))
        .await
        .assert_authenticated();

    Ok(())
}

#[laravel::test]
async fn users_can_reset_their_data_with_their_password(app: Application) -> laravel::Result<()> {
    let user = user().await?;
    app.post("/goals")
        .acting_as(&user)
        .form([
            ("name", "Casa"),
            ("target", "50.000.000"),
            ("saved", ""),
            ("target_date", "2030-06-01"),
        ])
        .await;
    app.post("/transactions")
        .acting_as(&user)
        .form(expense_form("10.000"))
        .await;

    app.delete("/data")
        .acting_as(&user)
        .form([("current_password", "equivocada")])
        .await;
    assert_eq!(Goal::query().get().await?.len(), 1);

    app.delete("/data")
        .acting_as(&user)
        .form([("current_password", "password")])
        .await
        .assert_redirect_to("/");

    assert!(Goal::query().get().await?.is_empty());
    assert!(Transaction::query().get().await?.is_empty());

    Ok(())
}

#[laravel::test]
async fn movements_can_be_searched_and_exported(app: Application) -> laravel::Result<()> {
    let user = user().await?;
    app.post("/transactions")
        .acting_as(&user)
        .form(expense_form("10.000"))
        .await;
    app.post("/transactions")
        .acting_as(&user)
        .form([
            ("currency", "cop"),
            ("kind", "expense"),
            ("category", "food"),
            ("amount", "5.000"),
            ("description", "=HYPERLINK(\"x\")"),
            ("occurred_on", "2026-12-02"),
        ])
        .await;

    app.get("/transactions?q=merc")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Transactions/Index")
        .has_count("transactions.data", 1);

    app.get("/transactions/export?from=2026-12-02")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_see("'=HYPERLINK")
        .assert_see("2026-12-02");

    Ok(())
}

#[laravel::test]
async fn people_manage_their_profile_and_photo(app: Application) -> laravel::Result<()> {
    let _disk = laravel::storage::fake("local")?;
    let user = user().await?;

    app.put("/profile")
        .acting_as(&user)
        .form([
            ("name", "Ana Pérez"),
            ("email", "ANA@example.com"),
            ("phone", "300 123 4567"),
        ])
        .await;
    let saved = User::find(user.id).await?.expect("the user");
    assert_eq!(saved.name, "Ana Pérez");
    assert_eq!(saved.email, "ana@example.com");
    assert_eq!(saved.phone.as_deref(), Some("300 123 4567"));

    app.get("/avatar").acting_as(&user).await.assert_not_found();

    app.post("/avatar")
        .acting_as(&user)
        .attach("photo", Attachment::fake_image("yo.png", 64, 64))
        .await;
    assert!(User::find(user.id).await?.expect("the user").avatar.is_some());

    app.post("/avatar")
        .acting_as(&user)
        .attach("photo", Attachment::fake("nota.pdf", 10))
        .await;

    app.delete("/avatar").acting_as(&user).await;
    assert!(User::find(user.id).await?.expect("the user").avatar.is_none());

    Ok(())
}

#[laravel::test]
async fn people_can_delete_their_account(app: Application) -> laravel::Result<()> {
    let user = user().await?;
    app.post("/transactions")
        .acting_as(&user)
        .form(expense_form("10.000"))
        .await;

    app.delete("/account")
        .acting_as(&user)
        .form([("current_password", "equivocada")])
        .await;
    assert!(User::find(user.id).await?.is_some());

    app.delete("/account")
        .acting_as(&user)
        .form([("current_password", "password")])
        .await
        .assert_redirect_to("/login");

    assert!(User::find(user.id).await?.is_none());
    assert_eq!(Transaction::query().count().await?, 0);

    Ok(())
}

#[laravel::test]
async fn every_page_opens_for_a_signed_in_user(app: Application) -> laravel::Result<()> {
    let user = user().await?;

    for (path, component) in [
        ("/", "Dashboard"),
        ("/transactions", "Transactions/Index"),
        ("/recurring", "Recurring/Index"),
        ("/cards", "Cards/Index"),
        ("/budgets", "Budgets/Index"),
        ("/goals", "Goals/Index"),
        ("/debts", "Debts/Index"),
        ("/reports", "Reports"),
        ("/simulator", "Simulator"),
        ("/categories", "Categories/Index"),
        ("/profile", "Profile/Show"),
    ] {
        app.get(path)
            .acting_as(&user)
            .await
            .assert_ok()
            .assert_inertia()
            .component(component);
    }

    Ok(())
}
