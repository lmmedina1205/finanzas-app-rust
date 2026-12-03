import { Link } from '@inertiajs/react';

import Section from '@/components/Section';

import { money } from '../finance';

export interface Free {
    own_money_cents: number;
    income_cents: number;
    fixed_cents: number;
    cards_cents: number;
    debts_cents: number;
    goals_cents: number;
    free_cents: number;
    per_day_cents: number;
    days_left: number;
}

export default function FreeToSpend({ free }: { free: Free }) {
    const short = free.free_cents < 0;
    const lines = [
        { label: 'Mi plata hoy', value: free.own_money_cents, sign: '' },
        { label: 'Ingresos fijos por llegar', value: free.income_cents, sign: '+' },
        { label: 'Gastos fijos por pagar', value: free.fixed_cents, sign: '−' },
        { label: 'Tarjetas: cortes de este mes', value: free.cards_cents, sign: '−' },
        { label: 'Deudas que vencen', value: free.debts_cents, sign: '−' },
        { label: 'Ahorro para objetivos', value: free.goals_cents, sign: '−' },
    ];

    return (
        <Section>
            <p className="text-xs text-slate-500">{short ? 'Te faltan este mes' : 'Puedes gastar este mes'}</p>
            <p className={`text-3xl font-semibold tabular-nums ${short ? 'text-red-600' : 'text-primary'}`}>
                {money(Math.abs(free.free_cents))}
            </p>
            {!short && (
                <p className="text-sm">
                    Unos {money(free.per_day_cents)} al día, {free.days_left === 1 ? 'hoy' : `${free.days_left} días`}
                </p>
            )}
            <details className="mt-3">
                <summary className="text-primary cursor-pointer text-sm font-medium">Ver cómo se calcula</summary>
                <dl className="mt-2 space-y-1 text-sm">
                    {lines.map((line) => (
                        <div key={line.label} className="flex justify-between gap-3">
                            <dt>{line.label}</dt>
                            <dd className="tabular-nums">
                                {line.value !== 0 && line.sign} {money(line.value)}
                            </dd>
                        </div>
                    ))}
                </dl>
                <p className="mt-2 text-xs text-slate-500">
                    No cuenta el cupo de crédito ni los presupuestos. Registra tus fijos en{' '}
                    <Link href="/recurring" className="underline">
                        Fijos
                    </Link>
                    .
                </p>
            </details>
        </Section>
    );
}
