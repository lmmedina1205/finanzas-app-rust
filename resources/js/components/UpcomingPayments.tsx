import type { Bank } from '../billing';
import CardMark from './CardMark';
import type { Franchise } from './FranchiseLogo';
import { Link } from '@inertiajs/react';

import Section from '@/components/Section';

import { Button } from '@/components/ui/button';

import { cardLabel, money, shortDate, today } from '../finance';

export interface Payment {
    card_id: number;
    last_four: string;
    name: string | null;
    bank: Bank | null;
    franchise: Franchise;
    cutoff_on: string;
    due_on: string;
    total_cents: number;
}

export default function UpcomingPayments({ payments }: { payments: Payment[] }) {
    return (
        <Section title="Próximos pagos de tarjeta">
            {payments.length === 0 && <p className="text-sm text-muted-foreground">No hay compras por pagar.</p>}
            <ul className="divide-y divide-border">
                {payments.map((payment) => (
                    <li key={`${payment.card_id}-${payment.cutoff_on}`} className="flex items-center gap-3 py-2">
                        <CardMark bank={payment.bank} franchise={payment.franchise} />
                        <div className="min-w-0 flex-1">
                            <p className="text-sm text-foreground">
                                {cardLabel({ ...payment, kind: 'credit' })} ·{' '}
                                {payment.due_on < today() ? 'vencido desde el' : 'paga máximo el'}{' '}
                                {shortDate(payment.due_on)}
                            </p>
                            <p className="text-sm text-muted-foreground">Corte del {shortDate(payment.cutoff_on)}</p>
                        </div>
                        <span className="text-sm font-semibold tabular-nums">{money(payment.total_cents)}</span>
                    </li>
                ))}
            </ul>
            {payments.length > 0 && (
                <p className="mt-2 text-sm text-muted-foreground">
                    Lo registrado en la app, menos los pagos que has reportado.
                </p>
            )}
            {payments.length > 0 && (
                <Button asChild size="sm" className="mt-3">
                    <Link href="/cards">Registrar pago</Link>
                </Button>
            )}
        </Section>
    );
}
