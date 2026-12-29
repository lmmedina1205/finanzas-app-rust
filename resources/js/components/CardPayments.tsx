import { router, useForm } from '@inertiajs/react';

import MoneyInput from '@/components/MoneyInput';
import Choice from '@/components/Choice';
import ConfirmDelete from '@/components/ConfirmDelete';
import Field from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { amountInput, cardLabel, money, shortDate, today } from '../finance';

export interface CardPayment {
    id: number;
    card_id: number;
    amount_cents: number;
    paid_on: string;
}

interface Props {
    cardId: number;
    owedCents: number;
    /** The unpaid amount of the next statement, offered as the amount to pay. */
    nextCents: number;
    debitCards: { id: number; kind: 'debit' | 'credit'; name: string | null; last_four: string }[];
    history: CardPayment[];
}

export default function CardPayments({ cardId, owedCents, nextCents, debitCards, history }: Props) {
    const form = useForm({ amount: '', paid_on: today(), source: 'external' });

    function submit(event: { preventDefault(): void }) {
        event.preventDefault();
        form.post(`/cards/${cardId}/payments`, { preserveScroll: true, onSuccess: () => form.reset() });
    }

    return (
        <div className="mt-4 border-t pt-4">
            <p className="mb-2 text-sm font-semibold text-foreground">Registrar pago</p>
            <p className="mb-3 text-sm text-muted-foreground">Deuda total: {money(owedCents)}</p>

            {owedCents > 0 && (
                <form onSubmit={submit} className="grid gap-3">
                    <Field label="Cuánto pagaste" error={form.errors.amount}>
                        {(id) => (
                            <>
                                <MoneyInput
                                    id={id}
                                    value={form.data.amount}
                                    onChange={(event) => form.setData('amount', event.target.value)}
                                />
                                <div className="flex flex-wrap gap-2">
                                    {nextCents > 0 && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => form.setData('amount', amountInput(nextCents))}
                                        >
                                            Próximo corte: {money(nextCents)}
                                        </Button>
                                    )}
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => form.setData('amount', amountInput(owedCents))}
                                    >
                                        Todo
                                    </Button>
                                </div>
                            </>
                        )}
                    </Field>
                    <Field label="Fecha del pago" error={form.errors.paid_on}>
                        {(id) => (
                            <Input
                                id={id}
                                type="date"
                                max={today()}
                                value={form.data.paid_on}
                                onChange={(event) => form.setData('paid_on', event.target.value)}
                            />
                        )}
                    </Field>
                    <Field label="Con qué pagaste" error={form.errors.source}>
                        {(id) => (
                            <Choice
                                id={id}
                                value={form.data.source}
                                onValueChange={(value) => form.setData('source', value)}
                                options={[
                                    { value: 'external', label: 'Dinero que no registro en la app' },
                                    { value: 'cash', label: 'Ingresos registrados en la app' },
                                    ...debitCards.map((card) => ({
                                        value: String(card.id),
                                        label: cardLabel(card),
                                    })),
                                ]}
                            />
                        )}
                    </Field>
                    <Button type="submit" disabled={form.processing}>
                        Registrar pago
                    </Button>
                </form>
            )}

            {history.length > 0 && (
                <ul className="mt-3 divide-y divide-border">
                    {history.map((payment) => (
                        <li key={payment.id} className="flex items-center justify-between gap-2 py-1 text-sm">
                            <span>
                                {shortDate(payment.paid_on)} · {money(payment.amount_cents)}
                            </span>
                            <ConfirmDelete
                                title={`¿Eliminar el pago de ${money(payment.amount_cents)}?`}
                                description="Tu deuda de la tarjeta vuelve a subir por ese valor."
                                onConfirm={() =>
                                    router.delete(`/card-payments/${payment.id}`, { preserveScroll: true })
                                }
                            />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
