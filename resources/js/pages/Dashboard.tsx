import { Link, router } from '@inertiajs/react';

import CardFunds from '@/components/CardFunds';
import type { Funds } from '@/components/CardFunds';
import PerformanceCharts from '@/components/PerformanceCharts';
import type { MonthTotals } from '@/components/PerformanceCharts';
import Section from '@/components/Section';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import UpcomingPayments from '@/components/UpcomingPayments';
import type { Payment } from '@/components/UpcomingPayments';

import TransactionForm from '../components/TransactionForm';
import TransactionRow from '../components/TransactionRow';
import { categories, money } from '../finance';
import type { Category, Transaction } from '../finance';
import AppLayout from '../layouts/AppLayout';

interface Props {
    month: string;
    balance: number;
    totals: { income: number; expense: number };
    spending: { category: Category; spent: number; fixed: number; limit: number | null }[];
    recent: Transaction[];
    payments: Payment[];
    history: MonthTotals[];
    cash: number;
    funds: Funds[];
}

export default function Dashboard({ month, balance, totals, spending, recent, payments, history, cash, funds }: Props) {
    const inCards = (kind: Funds['kind']) =>
        funds.filter((card) => card.kind === kind).reduce((sum, card) => sum + card.remaining_cents, 0);
    const breakdown = [
        { label: 'Cupo de crédito', value: inCards('credit') },
        { label: 'En débito', value: inCards('debit') },
        { label: 'Ingresos menos gastos sin tarjeta', value: cash },
    ].filter((part) => part.value !== 0);
    const stats = [
        { label: 'Saldo total', value: balance, color: balance < 0 ? 'text-red-600' : 'text-slate-900' },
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

            <div className="grid gap-4 sm:grid-cols-3">
                {stats.map((stat) => (
                    <Section key={stat.label}>
                        <p className="text-xs text-slate-500">{stat.label}</p>
                        <p className={`mt-1 text-2xl font-semibold tabular-nums ${stat.color}`}>{money(stat.value)}</p>
                        {stat.label === 'Saldo total' && funds.length > 0 && (
                            <ul className="mt-2 space-y-0.5 text-xs text-slate-500">
                                {breakdown.map((part) => (
                                    <li key={part.label}>
                                        {part.label}: {money(part.value)}
                                    </li>
                                ))}
                                {inCards('credit') > 0 && <li>El cupo de crédito es deuda disponible, no ahorro.</li>}
                            </ul>
                        )}
                    </Section>
                ))}
            </div>

            {funds.length > 0 && <CardFunds funds={funds} />}

            <PerformanceCharts history={history} spending={spending} />

            {payments.length > 0 && <UpcomingPayments payments={payments} />}

            <Section title="Nuevo movimiento">
                <TransactionForm />
            </Section>

            <div className="grid items-start gap-6 md:grid-cols-2">
                <Section title="Gastos por categoría">
                    {spending.length === 0 && <p className="text-sm text-slate-500">Sin gastos este mes.</p>}
                    <ul className="space-y-4">
                        {spending.map((row) => {
                            const over = row.limit !== null && row.spent > row.limit;
                            const percent = Math.min(100, (row.spent / (row.limit ?? largest)) * 100);

                            return (
                                <li key={row.category}>
                                    <div className="mb-1 flex justify-between gap-2 text-sm">
                                        <span>{categories[row.category].label}</span>
                                        <span className={`tabular-nums ${over ? 'font-semibold text-red-600' : ''}`}>
                                            {money(row.spent)}
                                            {row.limit !== null && ` de ${money(row.limit)}`}
                                        </span>
                                    </div>
                                    <Progress
                                        value={percent}
                                        aria-label={categories[row.category].label}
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
