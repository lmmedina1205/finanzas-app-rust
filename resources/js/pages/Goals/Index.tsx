import { Form, router, useForm } from '@inertiajs/react';
import { useState } from 'react';

import MoneyInput from '@/components/MoneyInput';
import ConfirmDelete from '@/components/ConfirmDelete';
import Field from '@/components/Field';
import Section from '@/components/Section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';

import { amountInput, money, projectedFinish, shortDate, today } from '../../finance';
import AppLayout from '../../layouts/AppLayout';

interface Goal {
    id: number;
    name: string;
    target_cents: number;
    saved_cents: number;
    target_date: string;
    created_at: string;
}

/** Months left to save in, counting the current one. */
function monthsLeft(date: string): number {
    const index = (value: string) => Number(value.slice(0, 4)) * 12 + Number(value.slice(5, 7));

    return Math.max(1, index(date) - index(today()) + 1);
}

export default function Index({ goals }: { goals: Goal[] }) {
    const [editing, setEditing] = useState<number | null>(null);

    return (
        <AppLayout title="Objetivos">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Objetivos a largo plazo</h1>

            <Section title="Nuevo objetivo">
                <GoalForm />
            </Section>

            {goals.length === 0 && <p className="text-sm text-muted-foreground">Todavía no tienes objetivos.</p>}

            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                {goals.map((goal) =>
                    editing === goal.id ? (
                        <div key={goal.id} className="sm:col-span-2">
                            <Section title="Editar objetivo">
                                <GoalForm goal={goal} onDone={() => setEditing(null)} />
                            </Section>
                        </div>
                    ) : (
                        <GoalCard key={goal.id} goal={goal} onEdit={() => setEditing(goal.id)} />
                    ),
                )}
            </div>
        </AppLayout>
    );
}

function GoalCard({ goal, onEdit }: { goal: Goal; onEdit: () => void }) {
    const remaining = Math.max(0, goal.target_cents - goal.saved_cents);
    const percent = Math.min(100, (goal.saved_cents / goal.target_cents) * 100);
    const overdue = remaining > 0 && goal.target_date < today();
    const finish = remaining > 0 ? projectedFinish(goal) : null;

    return (
        <Section title={goal.name}>
            <p className="text-2xl font-semibold text-foreground tabular-nums">{money(goal.saved_cents)}</p>
            <p className="mb-2 text-sm text-muted-foreground">
                de {money(goal.target_cents)} · {Math.floor(percent)} % · meta {shortDate(goal.target_date)}
            </p>
            <Progress value={percent} aria-label={goal.name} />
            <p className={`mt-2 text-sm ${overdue ? 'text-destructive' : ''}`}>
                {remaining === 0
                    ? '¡Objetivo cumplido!'
                    : overdue
                      ? `La fecha ya pasó y faltan ${money(remaining)}`
                      : `Ahorra ${money(Math.ceil(remaining / monthsLeft(goal.target_date)))} al mes para lograrlo`}
            </p>
            {finish && (
                <p className="text-sm text-muted-foreground">
                    A tu ritmo actual lo lograrías hacia {shortDate(finish)}
                    {finish > goal.target_date ? ', después de tu fecha meta.' : '.'}
                </p>
            )}

            <Form
                action={`/goals/${goal.id}/contributions`}
                method="post"
                resetOnSuccess
                options={{ preserveScroll: true }}
                className="mt-3"
            >
                {({ errors, processing }) => (
                    <>
                        <div className="flex gap-2">
                            <MoneyInput name="amount" aria-label="Valor del abono" placeholder="100.000" />
                            <Button type="submit" disabled={processing}>
                                Abonar
                            </Button>
                        </div>
                        {errors.amount && <p className="text-destructive mt-1 text-sm">{errors.amount}</p>}
                    </>
                )}
            </Form>

            <div className="mt-2 flex justify-end gap-1">
                <Button type="button" variant="ghost" size="sm" onClick={onEdit}>
                    Editar
                </Button>
                <ConfirmDelete
                    title={`¿Eliminar el objetivo "${goal.name}"?`}
                    description="Perderás lo que llevas ahorrado registrado en este objetivo."
                    onConfirm={() => router.delete(`/goals/${goal.id}`, { preserveScroll: true })}
                />
            </div>
        </Section>
    );
}

/** Creates a goal, or edits the given one. */
function GoalForm({ goal, onDone }: { goal?: Goal; onDone?: () => void }) {
    const form = useForm({
        name: goal?.name ?? '',
        target: amountInput(goal?.target_cents),
        saved: amountInput(goal?.saved_cents),
        target_date: goal?.target_date ?? '',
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

        if (goal) form.put(`/goals/${goal.id}`, options);
        else form.post('/goals', options);
    }

    const fields = [
        { name: 'name', label: 'Nombre', placeholder: 'Cuota inicial de vivienda' },
        { name: 'target', label: 'Meta (COP)', placeholder: '20.000.000' },
        { name: 'saved', label: 'Ya tengo ahorrado (opcional)', placeholder: '0' },
        { name: 'target_date', label: 'Fecha para lograrlo', placeholder: '' },
    ] as const;

    return (
        <form onSubmit={submit} className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
            {fields.map((field) => (
                <Field key={field.name} label={field.label} error={form.errors[field.name]}>
                    {(id) =>
                        field.name === 'target' || field.name === 'saved' ? (
                            <MoneyInput
                                id={id}
                                placeholder={field.placeholder}
                                value={form.data[field.name]}
                                onChange={(event) => form.setData(field.name, event.target.value)}
                            />
                        ) : (
                            <Input
                                id={id}
                                type={field.name === 'target_date' ? 'date' : 'text'}
                                placeholder={field.placeholder}
                                value={form.data[field.name]}
                                onChange={(event) => form.setData(field.name, event.target.value)}
                            />
                        )
                    }
                </Field>
            ))}
            <div className="flex justify-end gap-2 sm:col-span-2">
                {goal && (
                    <Button type="button" variant="ghost" onClick={onDone}>
                        Cancelar
                    </Button>
                )}
                <Button type="submit" disabled={form.processing}>
                    {goal ? 'Guardar cambios' : 'Crear objetivo'}
                </Button>
            </div>
        </form>
    );
}
