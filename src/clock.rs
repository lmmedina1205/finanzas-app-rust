//! The app is used in Colombia, so "today" is Bogotá's date rather than UTC's.

use laravel::time::civil::Date;

const TIMEZONE: &str = "America/Bogota";

pub fn today() -> Date {
    laravel::now()
        .in_tz(TIMEZONE)
        .expect("the Bogotá time zone is known")
        .date()
}
