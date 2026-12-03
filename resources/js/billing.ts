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
