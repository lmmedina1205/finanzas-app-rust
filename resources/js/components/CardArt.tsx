import { banks } from '../billing';
import type { Bank } from '../billing';
import { money } from '../finance';
import BankBadge, { bankStyles } from './BankBadge';
import FranchiseLogo from './FranchiseLogo';
import type { Franchise } from './FranchiseLogo';

export default function CardArt({
    bank,
    franchise,
    kind,
    lastFour,
    availableCents,
}: {
    bank: Bank | null;
    franchise: Franchise;
    kind: 'debit' | 'credit';
    lastFour: string;
    availableCents: number;
}) {
    return (
        <div
            className="mb-3 rounded-xl p-4 text-white shadow-md"
            style={{ background: `linear-gradient(135deg, #0f172a 45%, ${bankStyles[bank ?? 'other'].color})` }}
        >
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                    <BankBadge bank={bank} className="size-8" />
                    {bank ? banks[bank] : 'Sin banco'}
                </div>
                <span className="text-xs opacity-80">{kind === 'credit' ? 'Crédito' : 'Débito'}</span>
            </div>
            <p className="mt-4 font-mono tracking-widest">•••• •••• •••• {lastFour}</p>
            <div className="mt-3 flex items-end justify-between gap-2">
                <div>
                    <p className="text-xs opacity-80">Disponible</p>
                    <p className="text-xl font-semibold tabular-nums">{money(availableCents)}</p>
                </div>
                <FranchiseLogo franchise={franchise} />
            </div>
        </div>
    );
}
