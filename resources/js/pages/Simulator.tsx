import { router } from '@inertiajs/react';
import { useState } from 'react';

import MoneyInput from '@/components/MoneyInput';
import Choice from '@/components/Choice';
import Field from '@/components/Field';
import Section from '@/components/Section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { banks } from '../billing';
import type { BankRate } from '../billing';
import { money, shortDate } from '../finance';
import AppLayout from '../layouts/AppLayout';

interface Filters {
    kind: 'advance' | 'loan' | null;
    amount: string | null;
    months: number | null;
    rate: string | null;
    period: 'annual' | 'monthly' | null;
    method: 'fixed_capital' | 'fixed_payment' | null;
    fee: string | null;
}

interface Props {
    filters: Filters;
    outcome: {
        charges: { amount_cents: number; interest_cents: number }[];
        annual_rate_bp: number;
        interest_cents: number;
        fee_cents: number;
        total_cents: number;
    } | null;
    bankRates?: BankRate[];
    usuryBp?: number | null;
}

const percent = (bp: number) => `${(bp / 100).toLocaleString('es-CO', { maximumFractionDigits: 2 })} %`;

export default function Simulator({ filters, outcome, bankRates, usuryBp }: Props) {
    const [data, setData] = useState({
        kind: filters.kind ?? 'advance',
        amount: filters.amount ?? '',
        months: String(filters.months ?? 12),
        rate: filters.rate ?? '',
        period: filters.period ?? 'annual',
        method: filters.method ?? 'fixed_payment',
        fee: filters.fee ?? '',
    });
    const set = (changes: Partial<typeof data>) => setData((current) => ({ ...current, ...changes }));
    const advances = bankRates?.filter((rate) => rate.term === 'Avances en efectivo') ?? [];

    return (
        <AppLayout title="Simulador">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
                Simulador de avances y préstamos
            </h1>

            <Section>
                <form
                    className="grid grid-cols-1 items-start gap-3 sm:grid-cols-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        router.get('/simulator', data, { preserveState: true, preserveScroll: true });
                    }}
                >
                    <Field label="Qué quieres simular">
                        {(id) => (
                            <Choice
                                id={id}
                                value={data.kind}
                                onValueChange={(value) => set({ kind: value as 'advance' | 'loan', rate: '' })}
                                options={[
                                    { value: 'advance', label: 'Avance de tarjeta de crédito' },
                                    { value: 'loan', label: 'Préstamo suelto' },
                                ]}
                            />
                        )}
                    </Field>
                    <Field label="Valor (COP)">
                        {(id) => (
                            <MoneyInput
                                id={id}
                                placeholder="1.000.000"
                                value={data.amount}
                                onChange={(event) => set({ amount: event.target.value })}
                            />
                        )}
                    </Field>
                    <Field label="Plazo en meses (1 a 120)">
                        {(id) => (
                            <Input
                                id={id}
                                inputMode="numeric"
                                value={data.months}
                                onChange={(event) => set({ months: event.target.value.replace(/\D/g, '') })}
                            />
                        )}
                    </Field>
                    <Field label="Tasa de interés (%)">
                        {(id) => (
                            <Input
                                id={id}
                                inputMode="decimal"
                                placeholder={data.period === 'monthly' ? '2' : '28,3'}
                                value={data.rate}
                                onChange={(event) => set({ rate: event.target.value })}
                            />
                        )}
                    </Field>
                    <Field label="La tasa es">
                        {(id) => (
                            <Choice
                                id={id}
                                value={data.period}
                                onValueChange={(value) => set({ period: value as 'annual' | 'monthly' })}
                                options={[
                                    { value: 'annual', label: 'Efectiva anual' },
                                    { value: 'monthly', label: 'Mensual' },
                                ]}
                            />
                        )}
                    </Field>
                    <Field label="Forma de pago">
                        {(id) => (
                            <Choice
                                id={id}
                                value={data.method}
                                onValueChange={(value) => set({ method: value as 'fixed_capital' | 'fixed_payment' })}
                                options={[
                                    { value: 'fixed_payment', label: 'Cuota fija' },
                                    { value: 'fixed_capital', label: 'Capital fijo (la cuota baja)' },
                                ]}
                            />
                        )}
                    </Field>
                    <Field label="Comisión o costo único (opcional)">
                        {(id) => (
                            <MoneyInput
                                id={id}
                                placeholder="0"
                                value={data.fee}
                                onChange={(event) => set({ fee: event.target.value })}
                            />
                        )}
                    </Field>
                    {data.kind === 'advance' && advances.length > 0 && (
                        <Field label={`Usar promedio del banco (${shortDate(advances[0].week)})`}>
                            {(id) => (
                                <Choice
                                    id={id}
                                    placeholder="Elige el banco"
                                    onValueChange={(value) => {
                                        const found = advances.find((rate) => rate.bank === value);
                                        if (found) {
                                            set({
                                                rate: (found.rate_bp / 100).toFixed(2).replace('.', ','),
                                                period: 'annual',
                                            });
                                        }
                                    }}
                                    options={advances.map((rate) => ({
                                        value: rate.bank,
                                        label: `${banks[rate.bank]}: ${percent(rate.rate_bp)}`,
                                    }))}
                                />
                            )}
                        </Field>
                    )}
                    <div className="flex justify-end sm:col-span-3">
                        <Button type="submit">Calcular</Button>
                    </div>
                </form>
            </Section>

            {!outcome && filters.amount && (
                <p className="text-destructive text-sm">Revisa el valor, el plazo y la tasa.</p>
            )}

            {outcome && (
                <>
                    {usuryBp && outcome.annual_rate_bp > usuryBp && (
                        <p role="alert" className="text-destructive rounded-lg border border-current p-3 text-sm">
                            La tasa equivale a {percent(outcome.annual_rate_bp)} efectivo anual y supera el tope legal
                            de usura ({percent(usuryBp)}).
                        </p>
                    )}
                    <Section title="Resultado">
                        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {[
                                ['Primera cuota', money(outcome.charges[0].amount_cents)],
                                ['Intereses', money(outcome.interest_cents)],
                                ['Comisión', money(outcome.fee_cents)],
                                ['Total a pagar', money(outcome.total_cents)],
                            ].map(([label, value]) => (
                                <div key={label}>
                                    <dt className="text-sm text-muted-foreground">{label}</dt>
                                    <dd className="text-lg font-semibold text-foreground tabular-nums">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Tasa usada: {percent(outcome.annual_rate_bp)} efectivo anual. Es una estimación y no guarda
                            nada.
                        </p>
                    </Section>
                    <Section title="Plan de pagos">
                        <div className="max-h-80 overflow-y-auto">
                            <table className="w-full text-sm tabular-nums">
                                <thead className="text-left text-sm text-muted-foreground">
                                    <tr>
                                        <th className="py-1">Mes</th>
                                        <th>Cuota</th>
                                        <th>Interés</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {outcome.charges.map((charge, index) => (
                                        <tr key={index} className="border-t">
                                            <td className="py-1">{index + 1}</td>
                                            <td>{money(charge.amount_cents)}</td>
                                            <td>{money(charge.interest_cents)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Section>
                </>
            )}
        </AppLayout>
    );
}
