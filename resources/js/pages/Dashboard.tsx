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
            color: props.own_money < 0 ? 'text-destructive' : 'text-foreground',
        },
        { label: 'Lo que debo en tarjetas', value: props.owed, hint: 'Incluye intereses', color: 'text-destructive' },
        {
            label: 'Cupo disponible',
            value: props.credit_available,
            hint: 'No es plata tuya',
            color: 'text-muted-foreground',
        },
    ];
    const stats = [
        { label: 'Ingresos del mes', value: totals.income, color: 'text-positive' },
        { label: 'Gastos del mes', value: totals.expense, color: 'text-destructive' },
    ];
    const largest = Math.max(1, ...spending.map((row) => row.spent));

    return (
        <AppLayout title="Resumen">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Resumen</h1>
                <Input
                    type="month"
                    aria-label="Mes"
                    className="bg-card w-auto"
                    value={month}
                    onChange={(event) => event.target.value && router.get('/', { month: event.target.value })}
                />
            </div>

            <FreeToSpend free={props.free} />

            <Section>
                <dl className="grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-border">
                    {balances.map((stat) => (
                        <div key={stat.label} className="sm:px-6 sm:first:pl-0 sm:last:pr-0">
                            <dt className="text-sm text-muted-foreground">{stat.label}</dt>
                            <dd className={`mt-1 text-2xl font-semibold tabular-nums ${stat.color}`}>
                                {money(stat.value)}
                            </dd>
                            <dd className="mt-1 text-sm text-muted-foreground">{stat.hint}</dd>
                        </div>
                    ))}
                </dl>
            </Section>

            <Section>
                <dl className="grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-border">
                    {stats.map((stat) => (
                        <div key={stat.label} className="sm:px-6 sm:first:pl-0">
                            <dt className="text-sm text-muted-foreground">{stat.label}</dt>
                            <dd className={`mt-1 text-xl font-semibold tabular-nums ${stat.color}`}>
                                {money(stat.value)}
                            </dd>
                        </div>
                    ))}
                    <div className="sm:px-6 sm:last:pr-0">
                        <dt className="text-sm text-muted-foreground">Dólar hoy (TRM)</dt>
                        <dd className="mt-1 text-xl font-semibold text-foreground tabular-nums">
                            {dollar
                                ? money(dollar.rate_cents)
                                : dollar === undefined
                                  ? 'Consultando…'
                                  : 'No disponible'}
                        </dd>
                        {dollar?.previous_cents != null && (
                            <dd className="text-sm text-muted-foreground">
                                <span aria-hidden>{dollar.rate_cents >= dollar.previous_cents ? '▲' : '▼'} </span>
                                {dollar.rate_cents >= dollar.previous_cents ? 'Subió ' : 'Bajó '}
                                {money(Math.abs(dollar.rate_cents - dollar.previous_cents))} frente al anterior
                            </dd>
                        )}
                    </div>
                </dl>
            </Section>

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
                    {spending.length === 0 && <p className="text-sm text-muted-foreground">Sin gastos este mes.</p>}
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
                                        <span
                                            className={`tabular-nums ${over ? 'font-semibold text-destructive' : ''}`}
                                        >
                                            {money(row.spent)}
                                            {row.limit !== null && ` de ${money(row.limit)}`}
                                            {over && ' · superado'}
                                        </span>
                                    </div>
                                    <Progress
                                        value={percent}
                                        aria-label={categories.name(row.category)}
                                        className={over ? '*:bg-destructive' : ''}
                                    />
                                    {!over && row.limit !== null && row.spent >= row.limit * 0.8 && (
                                        <p className="mt-1 text-sm text-destructive">
                                            Llevas el {Math.floor((row.spent / row.limit) * 100)} % de tu presupuesto
                                        </p>
                                    )}
                                    {row.fixed > 0 && (
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            Incluye {money(row.fixed)} en cuotas programadas
                                        </p>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </Section>

                <Section title="Últimos movimientos del mes">
                    {recent.length === 0 && <p className="text-sm text-muted-foreground">Aún no hay movimientos.</p>}
                    <div className="divide-y divide-border">
                        {recent.map((transaction) => (
                            <TransactionRow key={transaction.id} transaction={transaction} />
                        ))}
                    </div>
                    <Link href="/transactions" className="mt-3 inline-block text-sm font-medium text-positive">
                        Ver todos
                    </Link>
                </Section>
            </div>
        </AppLayout>
    );
}
