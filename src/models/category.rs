use laravel::prelude::*;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Category {
    Salary,
    OtherIncome,
    Food,
    Housing,
    Transport,
    Utilities,
    Health,
    Leisure,
    Education,
    Other,
}

impl Category {
    pub fn is_income(self) -> bool {
        matches!(self, Self::Salary | Self::OtherIncome)
    }
}
