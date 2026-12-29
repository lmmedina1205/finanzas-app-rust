import { Form, router } from '@inertiajs/react';

import MoneyInput from '@/components/MoneyInput';
import Choice from '@/components/Choice';
import ConfirmDelete from '@/components/ConfirmDelete';
import Field from '@/components/Field';
import Section from '@/components/Section';
import { Button } from '@/components/ui/button';
import { money } from '../../finance';
import type { Category, Transaction } from '../../finance';
import { useCategories } from '../../hooks/use-categories';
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
    const categories = useCategories();
    const fixedThisMonth = (category: Category) =>
        total(months[0].charges.filter((charge) => charge.category === category));
    return (
        <AppLayout title="Presupuestos">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Presupuestos mensuales</h1>

            <Section title="Definir límite">
                <Form
                    action="/budgets"
                    method="post"
                    resetOnSuccess
                    className="grid grid-cols-1 items-start gap-3 sm:grid-cols-3"
                >
                    {({ errors, processing }) => (
                        <>
                            <Field label="Categoría" error={errors.category}>
                                {(id) => (
                                    <Choice
                                        id={id}
                                        name="category"
                                        defaultValue={categories.first('expense')}
                                        options={categories.options('expense')}
                                    />
                                )}
                            </Field>
                            <Field label="Límite por mes" error={errors.amount}>
                                {(id) => <MoneyInput id={id} name="amount" placeholder="500.000" />}
                            </Field>
                            <Button type="submit" className="sm:mt-5.5" disabled={processing}>
                                Guardar
                            </Button>
                        </>
                    )}
                </Form>
            </Section>

            <Section>
                {budgets.length === 0 && (
                    <p className="text-sm text-muted-foreground">Todavía no tienes presupuestos.</p>
                )}
                <ul className="divide-y divide-border">
                    {budgets.map((budget) => (
                        <li key={budget.id} className="flex items-center gap-4 py-3 text-sm">
                            {categories.mark(budget.category)}
                            <div className="flex-1">
                                <p className="text-foreground">{categories.name(budget.category)}</p>
                                {fixedThisMonth(budget.category) > 0 && (
                                    <p
                                        className={`text-sm ${fixedThisMonth(budget.category) > budget.limit_cents ? 'text-destructive' : 'text-muted-foreground'}`}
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
                                title={`¿Eliminar el presupuesto de ${categories.name(budget.category)}?`}
                                description="Esa categoría seguirá sin límite mensual."
                                onConfirm={() => router.delete(`/budgets/${budget.id}`, { preserveScroll: true })}
                            />
                        </li>
                    ))}
                </ul>
            </Section>

            <Section title="Cuotas de los próximos meses">
                <ul className="divide-y divide-border">
                    {months.map(({ month, charges }) => (
                        <li key={month} className="flex justify-between gap-4 py-2 text-sm">
                            <span>{monthName(month)}</span>
                            <span className="font-semibold tabular-nums">{money(total(charges))}</span>
                        </li>
                    ))}
                </ul>
            </Section>

            <Section title="Compras a cuotas">
                {purchases.length === 0 && (
                    <p className="text-sm text-muted-foreground">No tienes cuotas pendientes.</p>
                )}
                <ul className="divide-y divide-border">
                    {purchases.map((purchase) => (
                        <li key={purchase.id} className="flex flex-wrap items-center gap-4 py-3 text-sm">
                            <div className="flex-1">
                                <p className="text-foreground">{purchase.description}</p>
                                <p className="text-sm text-muted-foreground">
                                    {money(purchase.total_cents)} en {purchase.installments} cuotas · cobradas{' '}
                                    {purchase.charged}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    {purchase.annual_rate_bp === null
                                        ? 'Sin intereses'
                                        : `Con intereses: ${(purchase.annual_rate_bp / 100).toLocaleString('es-CO')} % E.A. · ${money(purchase.interest_cents)} en intereses`}
                                </p>
                            </div>
                            <span className="tabular-nums">Faltan {money(purchase.remaining_cents)}</span>
                            <ConfirmDelete
                                title={`¿Eliminar "${purchase.description}" y todas sus cuotas?`}
                                description="Se borran todas las cuotas, también las ya cobradas, y cambian tus informes."
                                confirm="Sí, eliminar compra"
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
