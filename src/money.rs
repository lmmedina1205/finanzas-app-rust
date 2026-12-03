use crate::models::Method;

/// Parses an amount typed the Colombian way into cents, without floating point:
/// `1.500.000`, `1.500,50`, `45,90`. A lone dot that doesn't group thousands is decimal (`45.90`).
pub fn parse_cents(input: &str) -> Option<i64> {
    let input = input.trim();
    let is_digits = |text: &str| !text.is_empty() && text.bytes().all(|byte| byte.is_ascii_digit());
    let is_grouped = |text: &str| {
        let mut groups = text.split('.');
        let first = groups.next().unwrap_or_default();

        is_digits(first) && first.len() <= 3 && groups.all(|group| group.len() == 3 && is_digits(group))
    };

    let (units, fraction) = match input.split_once(',') {
        Some((units, fraction)) => (units, Some(fraction)),
        None if is_grouped(input) => (input, None),
        None => match input.split_once('.') {
            Some((units, fraction)) => (units, Some(fraction)),
            None => (input, None),
        },
    };

    if units.contains('.') && !is_grouped(units) {
        return None;
    }
    if fraction.is_some_and(|fraction| !is_digits(fraction) || fraction.len() > 2) {
        return None;
    }

    let units = units.replace('.', "");
    if !is_digits(&units) || units.len() > 12 {
        return None;
    }

    let fraction = format!("{:0<2}", fraction.unwrap_or_default());

    Some(units.parse::<i64>().ok()? * 100 + fraction.parse::<i64>().ok()?)
}

pub fn parse_positive_cents(input: &str) -> Option<i64> {
    parse_cents(input).filter(|cents| *cents > 0)
}

/// Converts US cents to Colombian cents at a rate of pesos (in cents) per dollar, rounding half up.
pub fn usd_to_cop(usd_cents: i64, rate_cents: i64) -> Option<i64> {
    let cents = (i128::from(usd_cents) * i128::from(rate_cents) + 50) / 100;

    i64::try_from(cents)
        .ok()
        .filter(|cents| (1..=MAX_CENTS).contains(cents))
}

/// Splits a total into equal monthly charges; leftover cents go on the earliest ones.
pub fn split(total_cents: i64, parts: i32) -> impl Iterator<Item = i64> {
    let parts = i64::from(parts.max(1));
    let (base, extra) = (total_cents / parts, total_cents % parts);

    (0..parts).map(move |index| base + i64::from(index < extra))
}

#[derive(Debug, PartialEq, serde::Serialize)]
pub struct Charge {
    pub amount_cents: i64,
    pub interest_cents: i64,
}

/// The monthly charges of a deferred purchase. `interest` is the effective annual rate
/// in hundredths of a percent and the method, or `None` when interest-free.
pub fn schedule(total_cents: i64, parts: i32, interest: Option<(i64, Method)>) -> Vec<Charge> {
    let Some((annual_rate_bp, method)) = interest else {
        return split(total_cents, parts)
            .map(|amount_cents| Charge {
                amount_cents,
                interest_cents: 0,
            })
            .collect();
    };

    // Rates are inherently fractional; every charge is rounded back to whole cents...
    let monthly = (1.0 + annual_rate_bp as f64 / 10_000.0).powf(1.0 / 12.0) - 1.0;
    let payment = (total_cents as f64 * monthly / (1.0 - (1.0 + monthly).powi(-parts))).round() as i64;
    let mut balance = total_cents;

    split(total_cents, parts)
        .enumerate()
        .map(|(index, share)| {
            let interest_cents = (balance as f64 * monthly).round() as i64;
            let capital = match method {
                Method::FixedCapital => share,
                Method::FixedPayment if index + 1 == parts as usize => balance,
                Method::FixedPayment => (payment - interest_cents).min(balance),
            };
            balance -= capital;

            Charge {
                amount_cents: capital + interest_cents,
                interest_cents,
            }
        })
        .collect()
}

/// The largest typed amount, which also stays exact as a JavaScript number...
const MAX_CENTS: i64 = 99_999_999_999_999;
