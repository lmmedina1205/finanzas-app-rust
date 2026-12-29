import { router, useForm } from '@inertiajs/react';

import MoneyInput from '@/components/MoneyInput';
import Choice from '@/components/Choice';
import ConfirmDelete from '@/components/ConfirmDelete';
import Field from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { money, shortDate, today } from '../finance';

export interface CardTopUp {
    id: number;
    card_id: number;
    amount_cents: number;
    topped_up_on: string;
}

export default function CardTopUps({ cardId, history }: { cardId: number; history: CardTopUp[] }) {
    const form = useForm({ amount: '', topped_up_on: today(), source: 'external' });

    function submit(event: { preventDefault(): void }) {
        event.preventDefault();
        form.post(`/cards/${cardId}/top-ups`, { preserveScroll: true, onSuccess: () => form.reset() });
    }

    return (
        <div className="mt-4 border-t pt-4">
            <p className="mb-3 text-sm font-semibold text-foreground">Recargar</p>
            <form onSubmit={submit} className="grid gap-3">
                <Field label="Cuánto recargaste" error={form.errors.amount}>
                    {(id) => (
                        <MoneyInput
                            id={id}
                            placeholder="50.000"
                            value={form.data.amount}
                            onChange={(event) => form.setData('amount', event.target.value)}
                        />
                    )}
                </Field>
                <Field label="Fecha de la recarga" error={form.errors.topped_up_on}>
                    {(id) => (
                        <Input
                            id={id}
                            type="date"
                            max={today()}
                            value={form.data.topped_up_on}
                            onChange={(event) => form.setData('topped_up_on', event.target.value)}
                        />
                    )}
                </Field>
                <Field label="De dónde salió la plata" error={form.errors.source}>
                    {(id) => (
                        <Choice
                            id={id}
                            value={form.data.source}
                            onValueChange={(value) => form.setData('source', value)}
                            options={[
                                { value: 'external', label: 'Dinero que no registro en la app' },
                                { value: 'cash', label: 'Ingresos registrados en la app' },
                            ]}
                        />
                    )}
                </Field>
                <Button type="submit" disabled={form.processing}>
                    Registrar recarga
                </Button>
            </form>

            {history.length > 0 && (
                <ul className="mt-3 divide-y divide-border">
                    {history.map((topUp) => (
                        <li key={topUp.id} className="flex items-center justify-between gap-2 py-1 text-sm">
                            <span>
                                {shortDate(topUp.topped_up_on)} · {money(topUp.amount_cents)}
                            </span>
                            <ConfirmDelete
                                title={`¿Eliminar la recarga de ${money(topUp.amount_cents)}?`}
                                description="El saldo de la tarjeta baja por ese valor."
                                onConfirm={() => router.delete(`/card-top-ups/${topUp.id}`, { preserveScroll: true })}
                            />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
