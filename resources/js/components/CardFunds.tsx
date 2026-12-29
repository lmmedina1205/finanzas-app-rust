import type { Bank } from '../billing';
import CardMark from './CardMark';
import type { Franchise } from './FranchiseLogo';
import Section from '@/components/Section';
import { Progress } from '@/components/ui/progress';

import { cardLabel, money } from '../finance';

export interface Funds {
    card_id: number;
    kind: 'debit' | 'credit';
    last_four: string;
    name: string | null;
    bank: Bank | null;
    franchise: Franchise;
    starting_cents: number;
    used_cents: number;
    remaining_cents: number;
    owed_cents: number;
}

export function CardUsage({ card }: { card: Funds }) {
    // An empty card with no purchases is unused, not full...
    const percent =
        card.starting_cents > 0 ? (card.used_cents / card.starting_cents) * 100 : card.used_cents > 0 ? 100 : 0;
    const over = card.remaining_cents < 0;

    return (
        <div>
            <p className={`mb-1 text-sm ${over ? 'text-destructive' : 'text-muted-foreground'}`}>
                <span className="text-2xl font-semibold tabular-nums">
                    {percent.toLocaleString('es-CO', { maximumFractionDigits: 1 })} %
                </span>{' '}
                usado
            </p>
            <Progress
                value={Math.min(100, percent)}
                aria-label={`Uso de la tarjeta ${card.last_four}`}
                className={over ? '*:bg-destructive' : ''}
            />
            <p className="mt-1 text-sm text-muted-foreground">
                {money(card.used_cents)} de {money(card.starting_cents)}
            </p>
        </div>
    );
}

export default function CardFunds({ funds }: { funds: Funds[] }) {
    return (
        <Section title="Cómo van tus tarjetas">
            <ul className="space-y-4">
                {funds.map((card) => (
                    <li key={card.card_id}>
                        <div className="mb-1 flex flex-wrap justify-between gap-2 text-sm">
                            <span className="flex items-center gap-2">
                                <CardMark bank={card.bank} franchise={card.franchise} />
                                {cardLabel(card)}
                            </span>
                            <span className="font-semibold tabular-nums">Quedan {money(card.remaining_cents)}</span>
                        </div>
                        <CardUsage card={card} />
                    </li>
                ))}
            </ul>
        </Section>
    );
}
