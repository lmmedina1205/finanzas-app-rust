import { Form, router } from '@inertiajs/react';

import Choice from '@/components/Choice';
import ConfirmDelete from '@/components/ConfirmDelete';
import Field from '@/components/Field';
import Section from '@/components/Section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { categories, categoriesOf, categoryOptions, money } from '../../finance';
import type { Category, Transaction } from '../../finance';
import AppLayout from '../../layouts/AppLayout';

interface Props {
    budgets: { id: number; category: Category; limit_cents: number }[];
    months: { month: string; charges: Transaction[] }[];
    purchases: {
        id: number;
        description: string;
        total_cents: number;
        installments: number;
        charged: number;
        remaining_cents: number;
        interest_cents: number;
        annual_rate_bp: number | null;
    }[];
}

const total = (charges: Transaction[]) => charges.reduce((sum, charge) => sum + charge.amount_cents, 0);

function monthName(month: string): string {
    const name = new Date(`${month}-01T00:00:00`).toLocaleDateString('es', { month: 'long', year: 'numeric' });

    return name.charAt(0).toUpperCase() + name.slice(1);
}

export default function Index({ budgets, months, purchases }: Props) {
    const fixedThisMonth = (category: Category) =>
        total(months[0].charges.filter((charge) => charge.category === category));
    return (
        <AppLayout title="Presupuestos">
            <h1 className="text-xl font-semibold text-slate-900">Presupuestos mensuales</h1>

            <Section title="Definir límite">
                <Form action="/budgets" method="post" resetOnSuccess className="grid items-start gap-3 sm:grid-cols-3">
                    {({ errors, processing }) => (
                        <>
                            <Field label="Categoría" error={errors.category}>
                                {(id) => (
                                    <Choice
                                        id={id}
                                        name="category"
                                        defaultValue="food"
                                        options={categoryOptions(categoriesOf('expense'))}
                                    />
                                )}
                            </Field>
                            <Field label="Límite por mes" error={errors.amount}>
                                {(id) => <Input id={id} name="amount" inputMode="decimal" placeholder="500.000" />}
                            </Field>
                            <Button type="submit" className="sm:mt-5.5" disabled={processing}>
                                Guardar
                            </Button>
                        </>
                    )}
                </Form>
            </Section>

            <Section>
                {budgets.length === 0 && <p className="text-sm text-slate-500">Todavía no tienes presupuestos.</p>}
                <ul className="divide-y divide-slate-100">
                    {budgets.map((budget) => (
                        <li key={budget.id} className="flex items-center gap-4 py-3 text-sm">
                            <div className="flex-1">
                                <p className="text-slate-900">{categories[budget.category].label}</p>
                                {fixedThisMonth(budget.category) > 0 && (
                                    <p
                                        className={`text-xs ${fixedThisMonth(budget.category) > budget.limit_cents ? 'text-destructive' : 'text-slate-500'}`}
                                    >
                                        Cuotas este mes: {money(fixedThisMonth(budget.category))} ·{' '}
                                        {fixedThisMonth(budget.category) > budget.limit_cents
                                            ? 'supera el límite'
                                            : `quedan ${money(budget.limit_cents - fixedThisMonth(budget.category))} para otros gastos`}
                                    </p>
                                )}
                            </div>
                            <span className="font-semibold tabular-nums">{money(budget.limit_cents)}</span>
                            <ConfirmDelete
                                title={`¿Eliminar el presupuesto de ${categories[budget.category].label}?`}
                                onConfirm={() => router.delete(`/budgets/${budget.id}`, { preserveScroll: true })}
                            />
                        </li>
                    ))}
                </ul>
            </Section>

            <Section title="Cuotas de los próximos meses">
                <ul className="divide-y divide-slate-100">
                    {months.map(({ month, charges }) => (
                        <li key={month} className="flex justify-between gap-4 py-2 text-sm">
                            <span>{monthName(month)}</span>
                            <span className="font-semibold tabular-nums">{money(total(charges))}</span>
                        </li>
                    ))}
                </ul>
            </Section>

            <Section title="Compras a cuotas">
                {purchases.length === 0 && <p className="text-sm text-slate-500">No tienes cuotas pendientes.</p>}
                <ul className="divide-y divide-slate-100">
                    {purchases.map((purchase) => (
                        <li key={purchase.id} className="flex flex-wrap items-center gap-4 py-3 text-sm">
                            <div className="flex-1">
                                <p className="text-slate-900">{purchase.description}</p>
                                <p className="text-xs text-slate-500">
                                    {money(purchase.total_cents)} en {purchase.installments} cuotas · cobradas{' '}
                                    {purchase.charged}
                                </p>
                                <p className="text-xs text-slate-500">
                                    {purchase.annual_rate_bp === null
                                        ? 'Sin intereses'
                                        : `Con intereses: ${(purchase.annual_rate_bp / 100).toLocaleString('es-CO')} % E.A. · ${money(purchase.interest_cents)} en intereses`}
                                </p>
                            </div>
                            <span className="tabular-nums">Faltan {money(purchase.remaining_cents)}</span>
                            <ConfirmDelete
                                title={`¿Eliminar "${purchase.description}" y todas sus cuotas?`}
                                onConfirm={() =>
                                    router.delete(`/installment-plans/${purchase.id}`, { preserveScroll: true })
                                }
                            />
                        </li>
                    ))}
                </ul>
            </Section>
        </AppLayout>
    );
}
