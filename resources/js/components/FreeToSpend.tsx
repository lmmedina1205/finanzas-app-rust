import { Link } from '@inertiajs/react';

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
        <section
            aria-labelledby="free-to-spend"
            className={`rounded-xl px-5 py-6 text-primary-foreground shadow-sm sm:px-8 sm:py-8 ${short ? 'bg-destructive' : 'bg-primary'}`}
        >
            <h2 id="free-to-spend" className="text-base font-medium">
                {short ? 'Te faltan este mes' : 'Puedes gastar este mes'}
            </h2>
            <p className="font-display text-5xl font-bold tracking-tight tabular-nums sm:text-6xl">
                {money(Math.abs(free.free_cents))}
            </p>
            {!short && (
                <p className="mt-1 text-base">
                    Unos {money(free.per_day_cents)} al día, {free.days_left === 1 ? 'hoy' : `${free.days_left} días`}
                </p>
            )}
            <details className="mt-5 max-w-md">
                <summary className="cursor-pointer text-sm font-medium underline underline-offset-4">
                    Ver cómo se calcula
                </summary>
                <dl className="mt-3 space-y-1.5 text-sm">
                    {lines.map((line) => (
                        <div key={line.label} className="flex justify-between gap-3">
                            <dt>{line.label}</dt>
                            <dd className="tabular-nums">
                                {line.value !== 0 && line.sign} {money(line.value)}
                            </dd>
                        </div>
                    ))}
                </dl>
                <p className="mt-3 text-sm">
                    No cuenta el cupo de crédito ni los presupuestos. Registra tus fijos en{' '}
                    <Link href="/recurring" className="font-medium underline underline-offset-4">
                        Fijos
                    </Link>
                    .
                </p>
            </details>
        </section>
    );
}
