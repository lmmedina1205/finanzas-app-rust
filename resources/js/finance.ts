import { groupAmount } from './lib/amount';
import type { Bank } from './billing';
import type { Franchise } from './components/FranchiseLogo';

export type Kind = 'income' | 'expense';
export type Currency = 'cop' | 'usd';

/** A category's key, as stored on movements. */
export type Category = string;

export interface CategoryInfo {
    id: number;
    key: Category;
    name: string;
    kind: Kind;
    color: string;
    icon: string;
}

export interface Transaction {
    id: number;
    kind: Kind;
    category: Category;
    amount_cents: number;
    currency: Currency;
    usd_cents: number | null;
    exchange_rate_cents: number | null;
    description: string;
    occurred_on: string;
    card_id: number | null;
    installment_plan_id: number | null;
    installment_number: number | null;
    purchased_on: string | null;
}

export interface Plan {
    id: number;
    total_cents: number;
    installments: number;
    annual_rate_bp: number | null;
}

export interface CardSummary {
    id: number;
    kind: 'debit' | 'credit';
    last_four: string;
    bank: Bank | null;
    franchise: Franchise;
    cutoff_day: number | null;
    payment_day: number | null;
    name: string | null;
}

/** The card's own name, or its kind, followed by the last four digits. */
export function cardLabel(card: { name: string | null; kind?: 'debit' | 'credit'; last_four: string }): string {
    const fallback = card.kind === 'credit' ? 'Crédito' : card.kind === 'debit' ? 'Débito' : 'Tarjeta';

    return `${card.name ?? fallback} •••• ${card.last_four}`;
}

const pesos = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
});
const dollars = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'USD' });

export function money(cents: number): string {
    return pesos.format(cents / 100);
}

export function usd(cents: number): string {
    return dollars.format(cents / 100);
}

/** Cents as the text a form field expects, with a decimal comma. */
export function amountInput(cents: number | null | undefined): string {
    return cents == null ? '' : groupAmount((cents / 100).toFixed(2).replace('.', ',').replace(',00', ''));
}

export function shortDate(date: string): string {
    return new Date(`${date}T00:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function today(): string {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

const DAY = 86_400_000;

/** The date a goal would be reached at the pace saved so far, or null when it is too early to tell. */
export function projectedFinish(
    goal: { saved_cents: number; target_cents: number; created_at: string },
    now: Date = new Date(),
): string | null {
    const elapsed = (now.getTime() - new Date(goal.created_at).getTime()) / DAY;
    if (goal.saved_cents <= 0 || elapsed < 7) return null;

    const missing = Math.max(0, goal.target_cents - goal.saved_cents);
    const days = Math.ceil((missing / goal.saved_cents) * elapsed);

    return new Date(now.getTime() + days * DAY).toISOString().slice(0, 10);
}
