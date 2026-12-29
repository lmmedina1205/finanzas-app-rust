import { router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';

import MoneyInput from '@/components/MoneyInput';
import CardMark from '@/components/CardMark';
import Choice from '@/components/Choice';
import ConfirmDelete from '@/components/ConfirmDelete';
import Field from '@/components/Field';
import Section from '@/components/Section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { amountInput, cardLabel, money, shortDate, today } from '../../finance';
import type { CardSummary, Kind } from '../../finance';
import { useCategories } from '../../hooks/use-categories';
import AppLayout from '../../layouts/AppLayout';

interface Recurring {
    id: number;
    kind: Kind;
    category: string;
    description: string;
    amount_cents: number;
    card_id: number | null;
    day: number;
    next_on: string;
}

export default function Index({ recurrings }: { recurrings: Recurring[] }) {
    const { mark } = useCategories();
    const [editing, setEditing] = useState<number | null>(null);
    const total = (kind: Kind) =>
        recurrings.filter((row) => row.kind === kind).reduce((sum, row) => sum + row.amount_cents, 0);

    return (
        <AppLayout title="Fijos">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
                Movimientos fijos de cada mes
            </h1>

            <div className="grid grid-cols-2 gap-4">
                <Section>
                    <p className="text-sm text-muted-foreground">Ingresos al mes</p>
                    <p className="text-lg font-semibold text-positive tabular-nums">{money(total('income'))}</p>
                </Section>
                <Section>
                    <p className="text-sm text-muted-foreground">Gastos al mes</p>
                    <p className="text-lg font-semibold text-destructive tabular-nums">{money(total('expense'))}</p>
                </Section>
            </div>

            <Section title="Agregar fijo">
                <RecurringForm />
            </Section>

            <Section>
                {recurrings.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                        Agrega tu salario, arriendo, servicios, suscripciones o cuota de manejo.
                    </p>
                )}
                <ul className="divide-y divide-border">
                    {recurrings.map((row) =>
                        editing === row.id ? (
                            <li key={row.id} className="py-3">
                                <RecurringForm recurring={row} onDone={() => setEditing(null)} />
                            </li>
                        ) : (
                            <li key={row.id} className="flex flex-wrap items-center gap-3 py-3">
                                {mark(row.category)}
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-foreground">{row.description}</p>
                                    <p className="text-sm text-muted-foreground">
                                        Día {row.day} · próximo {shortDate(row.next_on)}
                                    </p>
                                </div>
                                <span
                                    className={`text-sm font-semibold tabular-nums ${row.kind === 'income' ? 'text-positive' : 'text-destructive'}`}
                                >
                                    {row.kind === 'income' ? '+' : '−'}
                                    {money(row.amount_cents)}
                                </span>
                                <div className="flex w-full justify-end gap-1 sm:w-auto">
                                    <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(row.id)}>
                                        Editar
                                    </Button>
                                    <ConfirmDelete
                                        title={`¿Dejar de repetir "${row.description}"?`}
                                        description="Los movimientos que ya se registraron se conservan; solo dejará de crear los próximos."
                                        confirm="Sí, dejar de repetir"
                                        onConfirm={() =>
                                            router.delete(`/recurring/${row.id}`, { preserveScroll: true })
                                        }
                                    />
                                </div>
                            </li>
                        ),
                    )}
                </ul>
            </Section>
        </AppLayout>
    );
}

/** Creates a repeating movement, or edits the given one. */
function RecurringForm({ recurring, onDone }: { recurring?: Recurring; onDone?: () => void }) {
    const categories = useCategories();
    const { paymentCards } = usePage<{ paymentCards: CardSummary[] }>().props;
    const form = useForm({
        kind: recurring?.kind ?? ('expense' as Kind),
        category: recurring?.category ?? categories.first('expense'),
        description: recurring?.description ?? '',
        amount: amountInput(recurring?.amount_cents),
        card_id: recurring?.card_id ? String(recurring.card_id) : '',
        next_on: recurring?.next_on ?? today(),
    });

    function submit(event: { preventDefault(): void }) {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onDone?.();
            },
        };

        if (recurring) form.put(`/recurring/${recurring.id}`, options);
        else form.post('/recurring', options);
    }

    return (
        <form onSubmit={submit} className="grid grid-cols-1 items-start gap-3 sm:grid-cols-3">
            <Field label="Tipo" error={form.errors.kind}>
                {(id) => (
                    <Choice
                        id={id}
                        value={form.data.kind}
                        onValueChange={(value) => {
                            const kind = value as Kind;
                            form.setData((data) => ({ ...data, kind, category: categories.first(kind) }));
                        }}
                        options={[
                            { value: 'expense', label: 'Gasto' },
                            { value: 'income', label: 'Ingreso' },
                        ]}
                    />
                )}
            </Field>
            <Field label="Categoría" error={form.errors.category}>
                {(id) => (
                    <Choice
                        id={id}
                        value={form.data.category}
                        onValueChange={(value) => form.setData('category', value)}
                        options={categories.options(form.data.kind)}
                    />
                )}
            </Field>
            <Field label="Descripción" error={form.errors.description}>
                {(id) => (
                    <Input
                        id={id}
                        maxLength={120}
                        placeholder="Arriendo, salario, Netflix…"
                        value={form.data.description}
                        onChange={(event) => form.setData('description', event.target.value)}
                    />
                )}
            </Field>
            <Field label="Monto en pesos" error={form.errors.amount}>
                {(id) => (
                    <MoneyInput
                        id={id}
                        value={form.data.amount}
                        onChange={(event) => form.setData('amount', event.target.value)}
                    />
                )}
            </Field>
            <Field label="Próxima fecha (se repite ese día)" error={form.errors.next_on}>
                {(id) => (
                    <Input
                        id={id}
                        type="date"
                        min={today()}
                        value={form.data.next_on}
                        onChange={(event) => form.setData('next_on', event.target.value)}
                    />
                )}
            </Field>
            {form.data.kind === 'expense' && (
                <Field label="Medio de pago" error={form.errors.card_id}>
                    {(id) => (
                        <Choice
                            id={id}
                            value={form.data.card_id || 'none'}
                            onValueChange={(value) => form.setData('card_id', value === 'none' ? '' : value)}
                            options={[
                                { value: 'none', label: 'Efectivo u otro' },
                                ...paymentCards.map((card) => ({
                                    value: String(card.id),
                                    label: cardLabel(card),
                                    icon: <CardMark bank={card.bank} franchise={card.franchise} />,
                                })),
                            ]}
                        />
                    )}
                </Field>
            )}
            <div className="flex justify-end gap-2 sm:col-span-3">
                {recurring && (
                    <Button type="button" variant="ghost" onClick={onDone}>
                        Cancelar
                    </Button>
                )}
                <Button type="submit" disabled={form.processing}>
                    {recurring ? 'Guardar cambios' : 'Agregar'}
                </Button>
            </div>
        </form>
    );
}
