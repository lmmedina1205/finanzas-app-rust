/** What the server says a purchase would look like. */
export interface Preview {
    statement: { cutoff_on: string; due_on: string } | null;
    first_cents: number | null;
    last_cents: number | null;
    interest_cents: number | null;
    average_bp: number | null;
}

export interface ExchangeRate {
    rate_cents: number;
    valid_from: string;
    previous_cents: number | null;
}

export function previewUrl(values: Record<string, string | number | boolean | null | undefined>): string {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
        if (value !== null && value !== undefined && value !== '') query.set(key, String(value));
    }

    return `/purchase-preview?${query.toString()}`;
}
