import { Link, router } from '@inertiajs/react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import Choice from '@/components/Choice';
import Field from '@/components/Field';
import Section from '@/components/Section';
import { Button } from '@/components/ui/button';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';

import { money, shortDate } from '../finance';
import type { Category, Transaction } from '../finance';
import { useCategories } from '../hooks/use-categories';
import AppLayout from '../layouts/AppLayout';

interface Props {
    from: string;
    to: string;
    category: Category | null;
    totals: { category: Category; total: number; count: number }[];
    months: { month: string; total: number }[];
    detail: Transaction[];
}

const monthLabel = (month: string) => new Date(`${month}-01T00:00:00`).toLocaleDateString('es', { month: 'short' });
const compact = new Intl.NumberFormat('es-CO', { notation: 'compact', maximumFractionDigits: 1 });

export default function Reports({ from, to, category, totals, months, detail }: Props) {
    const { name, color, mark, options } = useCategories();
    const all = totals.reduce((sum, row) => sum + row.total, 0);
    const total = detail.reduce((sum, row) => sum + row.amount_cents, 0);

    function show(changes: { from?: string; to?: string; category?: string | null }) {
        const query = Object.entries({ from, to, category, ...changes }).filter(([, value]) => value);
        router.get('/reports', Object.fromEntries(query) as Record<string, string>, { preserveScroll: true });
    }

    return (
        <AppLayout title="Informes">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Informe de gastos</h1>

            <Section>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Field label="Desde">
                        {(id) => (
                            <Input
                                id={id}
                                type="month"
                                value={from}
                                onChange={(event) => event.target.value && show({ from: event.target.value })}
                            />
                        )}
                    </Field>
                    <Field label="Hasta">
                        {(id) => (
                            <Input
                                id={id}
                                type="month"
                                value={to}
                                onChange={(event) => event.target.value && show({ to: event.target.value })}
                            />
                        )}
                    </Field>
                    <Field label="Categoría">
                        {(id) => (
                            <Choice
                                id={id}
                                value={category ?? 'all'}
                                onValueChange={(value) => show({ category: value === 'all' ? null : value })}
                                options={[{ value: 'all', label: 'Todas' }, ...options('expense')]}
                            />
                        )}
                    </Field>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                    Las cuotas cuentan en el mes en que se facturan. Máximo 24 meses.
                </p>
            </Section>

            <Section title={`Por categoría · ${money(all)}`}>
                {totals.length === 0 && <p className="text-sm text-muted-foreground">No hay gastos en este periodo.</p>}
                <ul className="space-y-3">
                    {totals.map((row) => (
                        <li key={row.category}>
                            <button
                                type="button"
                                className="w-full text-left"
                                onClick={() => show({ category: row.category === category ? null : row.category })}
                            >
                                <div className="mb-1 flex justify-between gap-2 text-sm">
                                    <span className={row.category === category ? 'font-semibold' : ''}>
                                        <span className="mr-2 inline-flex align-middle">
                                            {mark(row.category, 'size-6')}
                                        </span>
                                        {name(row.category)} ({row.count})
                                    </span>
                                    <span className="tabular-nums">
                                        {money(row.total)} · {Math.round((row.total / all) * 100)} %
                                    </span>
                                </div>
                                <Progress value={(row.total / all) * 100} aria-label={name(row.category)} />
                            </button>
                        </li>
                    ))}
                </ul>
            </Section>

            {months.length > 1 && (
                <Section title={`Mes a mes · ${category ? name(category) : 'Todas las categorías'}`}>
                    <ChartContainer
                        config={{ total: { label: 'Gasto', color: category ? color(category) : '#dc2626' } }}
                        className="aspect-auto h-56 w-full min-w-0"
                    >
                        <BarChart accessibilityLayer data={months}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="month" tickFormatter={monthLabel} tickLine={false} axisLine={false} />
                            <YAxis
                                tickFormatter={(cents: number) => compact.format(cents / 100)}
                                tickLine={false}
                                axisLine={false}
                                width={56}
                            />
                            <ChartTooltip
                                content={<ChartTooltipContent formatter={(value) => money(Number(value))} />}
                            />
                            <Bar dataKey="total" fill="var(--color-total)" radius={4} />
                        </BarChart>
                    </ChartContainer>
                </Section>
            )}

            <Section title={`Cada gasto · ${detail.length} por ${money(total)}`}>
                <ul className="divide-y divide-border">
                    {detail.map((expense) => (
                        <li key={expense.id} className="flex items-center gap-3 py-2">
                            {mark(expense.category)}
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm text-foreground">{expense.description}</p>
                                <p className="text-sm text-muted-foreground">
                                    {name(expense.category)} · {shortDate(expense.occurred_on)}
                                    {expense.installment_number !== null && ` · Cuota ${expense.installment_number}`}
                                </p>
                            </div>
                            <span className="text-sm font-semibold tabular-nums">{money(expense.amount_cents)}</span>
                        </li>
                    ))}
                </ul>
                <Button asChild variant="outline" size="sm" className="mt-3">
                    <Link href="/categories">Administrar categorías</Link>
                </Button>
            </Section>
        </AppLayout>
    );
}
