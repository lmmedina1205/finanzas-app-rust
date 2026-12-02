export const banks = {
    bancolombia: 'Bancolombia',
    davivienda: 'Davivienda',
    bogota: 'Banco de Bogotá',
    bbva: 'BBVA',
    nu: 'Nu',
    falabella: 'Banco Falabella',
    occidente: 'Banco de Occidente',
    av_villas: 'AV Villas',
    caja_social: 'Banco Caja Social',
    popular: 'Banco Popular',
    serfinanza: 'Serfinanza',
    tuya: 'Tuya (Éxito)',
    itau: 'Itaú',
    bancoomeva: 'Bancoomeva',
    gnb_sudameris: 'GNB Sudameris',
    banagrario: 'Banco Agrario',
    finandina: 'Finandina',
    lulo: 'Lulo Bank',
    nequi: 'Nequi',
    other: 'Otro',
};

export type Bank = keyof typeof banks;

export interface BankRate {
    bank: Bank;
    term: string;
    rate_bp: number;
    week: string;
}

/** The published bucket a number of instalments falls in; mirrors the server. */
function term(installments: number): string {
    if (installments <= 6) return 'Consumos entre 2 y 6 meses';
    if (installments <= 12) return 'Consumos entre 7 y 12 meses';
    if (installments <= 18) return 'Consumos entre 13 y 18 meses';
    if (installments <= 24) return 'Consumos entre 19 y 24 meses';
    if (installments <= 36) return 'Consumos entre 25 y 36 meses';
    return 'Consumos a más de 36 meses';
}

export function bankRate(rates: BankRate[] | undefined, bank: Bank | null | undefined, installments: number) {
    return rates?.find((rate) => rate.bank === bank && rate.term === term(installments));
}

/** When a purchase is billed and by when it is paid; mirrors the server. */
export function statementFor(purchasedOn: string, cutoffDay: number, paymentDay: number) {
    const [year, month, day] = purchasedOn.split('-').map(Number);
    // The day within a month (0-based, may overflow the year), or its last day when shorter...
    const dayOf = (monthIndex: number, wanted: number) =>
        new Date(
            Date.UTC(year, monthIndex, Math.min(wanted, new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate())),
        );

    let index = month - 1;
    if (day > dayOf(index, cutoffDay).getUTCDate()) index += 1;

    const cutoff = dayOf(index, cutoffDay);
    let due = dayOf(index, paymentDay);
    if (due <= cutoff) due = dayOf(index + 1, paymentDay);

    return { cutoffOn: cutoff.toISOString().slice(0, 10), dueOn: due.toISOString().slice(0, 10) };
}
