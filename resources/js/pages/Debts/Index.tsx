import { Form, router, useForm } from '@inertiajs/react';

import MoneyInput from '@/components/MoneyInput';
import Choice from '@/components/Choice';
import ConfirmDelete from '@/components/ConfirmDelete';
import Field from '@/components/Field';
import Section from '@/components/Section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';

import { money, shortDate, today } from '../../finance';
import AppLayout from '../../layouts/AppLayout';

type Direction = 'i_owe' | 'owed_to_me';

interface Debt {
    id: number;
    direction: Direction;
    person: string;
    concept: string | null;
    amount_cents: number;
    borrowed_on: string;
    due_on: string | null;
    remaining_cents: number;
    payments: { id: number; amount_cents: number; paid_on: string }[];
}

const groups: { direction: Direction; title: string }[] = [
    { direction: 'i_owe', title: 'Yo debo' },
    { direction: 'owed_to_me', title: 'Me deben' },
];

export default function Index({ debts }: { debts: Debt[] }) {
    const pending = (direction: Direction) =>
        debts.filter((debt) => debt.direction === direction).reduce((sum, debt) => sum + debt.remaining_cents, 0);

    return (
        <AppLayout title="Deudas">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Libreta de deudas</h1>

            <div className="grid grid-cols-2 gap-4">
                {groups.map((group) => (
                    <Section key={group.direction}>
                        <p className="text-sm text-muted-foreground">{group.title}</p>
                        <p
                            className={`text-xl font-semibold tabular-nums ${group.direction === 'i_owe' ? 'text-destructive' : 'text-positive'}`}
                        >
                            {money(pending(group.direction))}
                        </p>
                    </Section>
                ))}
            </div>

            <Section title="Anotar deuda">
                <DebtForm />
            </Section>

            {groups.map((group) => {
                const list = debts.filter((debt) => debt.direction === group.direction);
                if (list.length === 0) return null;

                return (
                    <div key={group.direction} className="space-y-3">
                        <h2 className="text-sm font-semibold text-foreground">{group.title}</h2>
                        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                            {list.map((debt) => (
                                <DebtCard key={debt.id} debt={debt} />
                            ))}
                        </div>
                    </div>
                );
            })}

            <p className="text-sm text-muted-foreground">La libreta no cambia tu saldo ni tus presupuestos.</p>
        </AppLayout>
    );
}

function DebtCard({ debt }: { debt: Debt }) {
    const percent = ((debt.amount_cents - debt.remaining_cents) / debt.amount_cents) * 100;
    const overdue = debt.remaining_cents > 0 && debt.due_on !== null && debt.due_on < today();

    return (
        <Section title={debt.person}>
            {debt.concept && <p className="text-sm">{debt.concept}</p>}
            <p className="mt-1 text-2xl font-semibold text-foreground tabular-nums">{money(debt.remaining_cents)}</p>
            <p className={`mb-2 text-sm ${overdue ? 'text-destructive' : 'text-muted-foreground'}`}>
                {debt.remaining_cents === 0 ? 'Saldada' : 'Falta'} · de {money(debt.amount_cents)} del{' '}
                {shortDate(debt.borrowed_on)}
                {debt.due_on && ` · ${overdue ? 'venció' : 'vence'} el ${shortDate(debt.due_on)}`}
            </p>
            <Progress value={percent} aria-label={`Pagado de la deuda con ${debt.person}`} />

            {debt.remaining_cents > 0 && (
                <Form
                    action={`/debts/${debt.id}/payments`}
                    method="post"
                    resetOnSuccess
                    options={{ preserveScroll: true }}
                    className="mt-3"
                >
                    {({ errors, processing }) => (
                        <>
                            <div className="flex gap-2">
                                <MoneyInput name="amount" aria-label="Abono" placeholder="Abono" />
                                <Button type="submit" disabled={processing}>
                                    Abonar
                                </Button>
                            </div>
                            {errors.amount && <p className="text-destructive mt-1 text-sm">{errors.amount}</p>}
                        </>
                    )}
                </Form>
            )}

            {debt.payments.length > 0 && (
                <ul className="mt-2 text-sm text-muted-foreground">
                    {debt.payments.map((payment) => (
                        <li key={payment.id}>
                            {shortDate(payment.paid_on)}: abono de {money(payment.amount_cents)}
                        </li>
                    ))}
                </ul>
            )}

            <div className="mt-2 flex justify-end">
                <ConfirmDelete
                    title={`¿Eliminar la deuda con ${debt.person}?`}
                    description="Se borra también su historial de pagos."
                    onConfirm={() => router.delete(`/debts/${debt.id}`, { preserveScroll: true })}
                />
            </div>
        </Section>
    );
}

function DebtForm() {
    const form = useForm({
        direction: 'i_owe' as Direction,
        person: '',
        concept: '',
        amount: '',
        borrowed_on: today(),
        due_on: '',
    });

    const fields = [
        { name: 'person', label: 'Persona', type: 'text' },
        { name: 'amount', label: 'Valor (COP)', type: 'text' },
        { name: 'concept', label: 'Concepto (opcional)', type: 'text' },
        { name: 'borrowed_on', label: 'Fecha', type: 'date' },
        { name: 'due_on', label: 'Fecha límite (opcional)', type: 'date' },
    ] as const;

    return (
        <form
            className="grid grid-cols-1 items-start gap-3 sm:grid-cols-3"
            onSubmit={(event) => {
                event.preventDefault();
                form.post('/debts', { preserveScroll: true, onSuccess: () => form.reset() });
            }}
        >
            <Field label="Quién debe" error={form.errors.direction}>
                {(id) => (
                    <Choice
                        id={id}
                        value={form.data.direction}
                        onValueChange={(value) => form.setData('direction', value as Direction)}
                        options={[
                            { value: 'i_owe', label: 'Yo debo' },
                            { value: 'owed_to_me', label: 'Me deben' },
                        ]}
                    />
                )}
            </Field>
            {fields.map((field) => (
                <Field key={field.name} label={field.label} error={form.errors[field.name]}>
                    {(id) =>
                        field.name === 'amount' ? (
                            <MoneyInput
                                id={id}
                                value={form.data[field.name]}
                                onChange={(event) => form.setData(field.name, event.target.value)}
                            />
                        ) : (
                            <Input
                                id={id}
                                type={field.type}
                                value={form.data[field.name]}
                                onChange={(event) => form.setData(field.name, event.target.value)}
                            />
                        )
                    }
                </Field>
            ))}
            <div className="flex justify-end sm:col-span-3">
                <Button type="submit" disabled={form.processing}>
                    Anotar
                </Button>
            </div>
        </form>
    );
}
