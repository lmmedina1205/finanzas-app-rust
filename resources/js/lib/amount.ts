/** Writes an amount the Colombian way while it is typed: `1500000,5` becomes `1.500.000,5`. */
export function groupAmount(text: string): string {
    const [units, ...rest] = text.replace(/[^\d,]/g, '').split(',');
    const grouped = units.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    return rest.length === 0 ? grouped : `${grouped || '0'},${rest.join('').slice(0, 2)}`;
}

/** Where the cursor goes after regrouping: behind the same number of digits and commas. */
export function cursorAfter(formatted: string, typed: number): number {
    let position = 0;
    for (let seen = 0; position < formatted.length && seen < typed; position++) {
        if (formatted[position] !== '.') seen++;
    }

    return position;
}
