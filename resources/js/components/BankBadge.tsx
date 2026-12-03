import { banks } from '../billing';
import type { Bank } from '../billing';

/** Original initials on each bank's colour, not the banks' own logos. */
export const bankStyles: Record<Bank, { initials: string; color: string; ink: string }> = {
    bancolombia: { initials: 'BC', color: '#fdda24', ink: '#1c1c1c' },
    davivienda: { initials: 'DV', color: '#d71920', ink: '#fff' },
    bogota: { initials: 'BB', color: '#003a70', ink: '#fff' },
    bbva: { initials: 'BV', color: '#004481', ink: '#fff' },
    nu: { initials: 'Nu', color: '#820ad1', ink: '#fff' },
    falabella: { initials: 'BF', color: '#0f7a3d', ink: '#fff' },
    occidente: { initials: 'BO', color: '#0066b3', ink: '#fff' },
    av_villas: { initials: 'AV', color: '#c8102e', ink: '#fff' },
    caja_social: { initials: 'CS', color: '#00539b', ink: '#fff' },
    popular: { initials: 'BP', color: '#00875a', ink: '#fff' },
    serfinanza: { initials: 'SF', color: '#e35205', ink: '#fff' },
    tuya: { initials: 'TY', color: '#ffcc00', ink: '#1c1c1c' },
    itau: { initials: 'It', color: '#ec7000', ink: '#fff' },
    bancoomeva: { initials: 'BM', color: '#006b54', ink: '#fff' },
    gnb_sudameris: { initials: 'GN', color: '#1d3c6e', ink: '#fff' },
    banagrario: { initials: 'BA', color: '#2e7d32', ink: '#fff' },
    finandina: { initials: 'FA', color: '#b71c1c', ink: '#fff' },
    lulo: { initials: 'Lu', color: '#c6f432', ink: '#1c1c1c' },
    nequi: { initials: 'Nq', color: '#200020', ink: '#ff4d94' },
    other: { initials: '··', color: '#475569', ink: '#fff' },
};

export default function BankBadge({ bank, className = 'size-6' }: { bank: Bank | null; className?: string }) {
    const style = bankStyles[bank ?? 'other'];

    return (
        <svg
            viewBox="0 0 24 24"
            role="img"
            aria-label={bank ? banks[bank] : 'Sin banco'}
            className={`shrink-0 ${className}`}
        >
            <rect width="24" height="24" rx="7" fill={style.color} />
            <text
                x="12"
                y="15.5"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="800"
                fontFamily="Arial, sans-serif"
                fill={style.ink}
            >
                {style.initials}
            </text>
        </svg>
    );
}
