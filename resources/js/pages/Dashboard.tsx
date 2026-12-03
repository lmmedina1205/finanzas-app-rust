import { Link, router } from '@inertiajs/react';

import FreeToSpend from '@/components/FreeToSpend';
import type { Free } from '@/components/FreeToSpend';
import CardFunds from '@/components/CardFunds';
import type { Funds } from '@/components/CardFunds';
import PerformanceCharts from '@/components/PerformanceCharts';
import type { MonthTotals } from '@/components/PerformanceCharts';
import Section from '@/components/Section';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import UpcomingPayments from '@/components/UpcomingPayments';
import type { Payment } from '@/components/UpcomingPayments';

import TransactionRow from '../components/TransactionRow';
import { money } from '../finance';
import type { Category, Transaction } from '../finance';
import { useCategories } from '../hooks/use-categories';
import AppLayout from '../layouts/AppLayout';
import type { ExchangeRate } from '../preview';

interface Props {
    month: string;
    own_money: number;
    free: Free;
    owed: number;
    credit_available: number;
    has_income: boolean;
    dollar?: ExchangeRate | null;
    totals: { income: number; expense: number };
    spending: { category: Category; spent: number; fixed: number; limit: number | null }[];
    recent: Transaction[];
    payments: Payment[];
    history: MonthTotals[];
    funds: Funds[];
}

export default function Dashboard(props: Props) {
    const categories = useCategories();
    const { month, totals, spending, recent, payments, history, funds, dollar } = props;
    const balances = [
        {
            label: 'Mi plata',
            value: props.own_money,
            hint: 'Débito, efectivo e ingresos',
            color: props.own_money < 0 ? 'text-red-600' : 'text-slate-900',
        },
        { label: 'Lo que debo en tarjetas', value: props.owed, hint: 'Incluye intereses', color: 'text-red-600' },
        {
            label: 'Cupo disponible',
            value: props.credit_available,
            hint: 'No es plata tuya',
            color: 'text-slate-500',
        },
    ];
    const stats = [
        { label: 'Ingresos del mes', value: totals.income, color: 'text-emerald-700' },
        { label: 'Gastos del mes', value: totals.expense, color: 'text-red-600' },
    ];
    const largest = Math.max(1, ...spending.map((row) => row.spent));

    return (
        <AppLayout title="Resumen">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold text-slate-900">Resumen</h1>
                <Input
                    type="month"
                    aria-label="Mes"
                    className="bg-card w-auto"
                    value={month}
                    onChange={(event) => event.target.value && router.get('/', { month: event.target.value })}
                />
            </div>

            <FreeToSpend free={props.free} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {balances.map((stat) => (
                    <Section key={stat.label}>
                        <p className="text-xs text-slate-500">{stat.label}</p>
                        <p className={`mt-1 text-2xl font-semibold tabular-nums ${stat.color}`}>{money(stat.value)}</p>
                        <p className="mt-1 text-xs text-slate-500">{stat.hint}</p>
                    </Section>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {stats.map((stat) => (
                    <Section key={stat.label}>
                        <p className="text-xs text-slate-500">{stat.label}</p>
                        <p className={`mt-1 text-xl font-semibold tabular-nums ${stat.color}`}>{money(stat.value)}</p>
                    </Section>
                ))}
                <Section>
                    <p className="text-xs text-slate-500">Dólar hoy (TRM)</p>
                    <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                        {dollar ? money(dollar.rate_cents) : dollar === undefined ? 'Consultando…' : 'No disponible'}
                    </p>
                    {dollar?.previous_cents != null && (
                        <p className="text-xs text-slate-500">
                            {dollar.rate_cents >= dollar.previous_cents ? '▲' : '▼'}{' '}
                            {money(Math.abs(dollar.rate_cents - dollar.previous_cents))} frente al anterior
                        </p>
                    )}
                </Section>
            </div>

            {!props.has_income && (
                <p className="bg-muted rounded-lg px-3 py-2 text-sm">
                    Aún no has registrado ingresos. Agrégalos con el botón + (Tipo: Ingreso) para que tu plata y las
                    gráficas sean reales.
                </p>
            )}

            {funds.length > 0 && <CardFunds funds={funds} />}

            <PerformanceCharts history={history} spending={spending} />

            {payments.length > 0 && <UpcomingPayments payments={payments} />}

            <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
                <Section title="Gastos por categoría">
                    {spending.length === 0 && <p className="text-sm text-slate-500">Sin gastos este mes.</p>}
                    <ul className="space-y-4">
                        {spending.map((row) => {
                            const over = row.limit !== null && row.spent > row.limit;
                            const percent = Math.min(100, (row.spent / (row.limit ?? largest)) * 100);

                            return (
                                <li key={row.category}>
                                    <div className="mb-1 flex justify-between gap-2 text-sm">
                                        <span className="flex items-center gap-2">
                                            {categories.mark(row.category, 'size-6')}
                                            {categories.name(row.category)}
                                        </span>
                                        <span className={`tabular-nums ${over ? 'font-semibold text-red-600' : ''}`}>
                                            {money(row.spent)}
                                            {row.limit !== null && ` de ${money(row.limit)}`}
                                        </span>
                                    </div>
                                    <Progress
                                        value={percent}
                                        aria-label={categories.name(row.category)}
                                        className={over ? '*:bg-destructive' : ''}
                                    />
                                    {row.fixed > 0 && (
                                        <p className="mt-1 text-xs text-slate-500">
                                            Incluye {money(row.fixed)} en cuotas programadas
                                        </p>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </Section>

                <Section title="Últimos movimientos del mes">
                    {recent.length === 0 && <p className="text-sm text-slate-500">Aún no hay movimientos.</p>}
                    <div className="divide-y divide-slate-100">
                        {recent.map((transaction) => (
                            <TransactionRow key={transaction.id} transaction={transaction} />
                        ))}
                    </div>
                    <Link href="/transactions" className="mt-3 inline-block text-sm font-medium text-emerald-700">
                        Ver todos
                    </Link>
                </Section>
            </div>
        </AppLayout>
    );
}
