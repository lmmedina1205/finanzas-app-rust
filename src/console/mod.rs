use laravel::db;
use laravel::schedule::{self, Schedule};

use crate::clock;

const BACKUPS: &str = "storage/backups";
const KEPT: usize = 14;

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule.call(backup_database).daily_at("03:00");
}

/// A consistent copy of the database each day, keeping the latest two weeks.
pub async fn backup_database() -> laravel::Result<()> {
    tokio::fs::create_dir_all(BACKUPS).await?;

    let path = format!("{BACKUPS}/database-{}.sqlite", clock::today());
    let _ = tokio::fs::remove_file(&path).await;
    db::query!("VACUUM INTO {path}").statement().await?;

    let mut copies = Vec::new();
    let mut entries = tokio::fs::read_dir(BACKUPS).await?;
    while let Some(entry) = entries.next_entry().await? {
        copies.push(entry.path());
    }
    copies.sort();

    for old in copies.iter().take(copies.len().saturating_sub(KEPT)) {
        tokio::fs::remove_file(old).await?;
    }

    Ok(())
}
