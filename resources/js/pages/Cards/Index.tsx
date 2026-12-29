import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';

import MoneyInput from '@/components/MoneyInput';
import Choice from '@/components/Choice';
import { CardUsage } from '@/components/CardFunds';
import type { Funds } from '@/components/CardFunds';
import CardPayments from '@/components/CardPayments';
import type { CardPayment } from '@/components/CardPayments';
import CardTopUps from '@/components/CardTopUps';
import type { CardTopUp } from '@/components/CardTopUps';
import BankBadge from '@/components/BankBadge';
import CardArt from '@/components/CardArt';
import ConfirmDelete from '@/components/ConfirmDelete';
import Field from '@/components/Field';
import FranchiseLogo, { franchises } from '@/components/FranchiseLogo';
import type { Franchise } from '@/components/FranchiseLogo';
import Section from '@/components/Section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import UpcomingPayments from '@/components/UpcomingPayments';
import type { Payment } from '@/components/UpcomingPayments';

import { banks } from '../../billing';
import { useJson } from '../../hooks/use-json';
import { previewUrl } from '../../preview';
import type { Preview } from '../../preview';
import type { Bank } from '../../billing';
import { amountInput, cardLabel, money, shortDate, today } from '../../finance';
import AppLayout from '../../layouts/AppLayout';

type CardKind = 'debit' | 'credit';

interface Card {
    id: number;
    kind: CardKind;
    franchise: Franchise;
    last_four: string;
    available_cents: number;
    expires_on: string;
    fee_ends_on: string | null;
    bank: Bank | null;
    cutoff_day: number | null;
    payment_day: number | null;
    name: string | null;
}

const kinds = { debit: 'Débito', credit: 'Crédito' };

const months = Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1),
    label: `${String(index + 1).padStart(2, '0')} - ${new Date(2000, index).toLocaleDateString('es', { month: 'long' })}`,
}));

interface Props {
    cards: Card[];
    payments: Payment[];
    funds: Funds[];
    history: CardPayment[];
    topUps: CardTopUp[];
}

export default function Index({ cards, payments, funds, history, topUps }: Props) {
    const [editing, setEditing] = useState<number | null>(null);

    return (
        <AppLayout title="Tarjetas">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Tarjetas</h1>

            <Section title="Nueva tarjeta">
                <CardForm />
            </Section>

            {cards.length === 0 && <p className="text-sm text-muted-foreground">Todavía no tienes tarjetas.</p>}

            <UpcomingPayments payments={payments} />

            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                {cards.map((card) =>
                    editing === card.id ? (
                        <div key={card.id} className="sm:col-span-2">
                            <Section title="Editar tarjeta">
                                <CardForm card={card} onDone={() => setEditing(null)} />
                            </Section>
                        </div>
                    ) : (
                        <Section key={card.id} title={cardLabel(card)}>
                            <CardArt
                                bank={card.bank}
                                franchise={card.franchise}
                                kind={card.kind}
                                lastFour={card.last_four}
                                availableCents={
                                    funds.find((row) => row.card_id === card.id)?.remaining_cents ??
                                    card.available_cents
                                }
                            />
                            {(!card.bank || (card.kind === 'credit' && !card.cutoff_day)) && (
                                <p className="text-destructive mb-2 text-sm">
                                    Edita la tarjeta para completar el banco y las fechas.
                                </p>
                            )}
                            <p className="text-sm text-muted-foreground">
                                {card.kind === 'credit'
                                    ? `De ${money(card.available_cents)} registrados, menos compras y más pagos`
                                    : `Saldo inicial ${money(card.available_cents)}, más recargas, menos compras y pagos`}
                            </p>
                            {funds
                                .filter((row) => row.card_id === card.id)
                                .map((row) => (
                                    <div key={row.card_id} className="mt-3">
                                        <CardUsage card={row} />
                                    </div>
                                ))}
                            <dl className="mt-3 space-y-1 text-sm">
                                {card.cutoff_day && card.payment_day && (
                                    <div className="flex justify-between gap-2">
                                        <dt>Corte y pago</dt>
                                        <dd>
                                            Corte el {card.cutoff_day} · pago el {card.payment_day}
                                        </dd>
                                    </div>
                                )}
                                <div className="flex justify-between gap-2">
                                    <dt>Vence</dt>
                                    <dd className={card.expires_on < today() ? 'text-destructive font-semibold' : ''}>
                                        {card.expires_on.slice(5, 7)}/{card.expires_on.slice(0, 4)}
                                        {card.expires_on < today() && ' (vencida)'}
                                    </dd>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <dt>Fin de la cuota de manejo</dt>
                                    <dd>{card.fee_ends_on ? shortDate(card.fee_ends_on) : 'Sin fecha'}</dd>
                                </div>
                            </dl>
                            {card.kind === 'debit' && (
                                <CardTopUps
                                    cardId={card.id}
                                    history={topUps.filter((topUp) => topUp.card_id === card.id)}
                                />
                            )}
                            {card.kind === 'credit' && (
                                <CardPayments
                                    cardId={card.id}
                                    owedCents={funds.find((row) => row.card_id === card.id)?.owed_cents ?? 0}
                                    nextCents={payments.find((row) => row.card_id === card.id)?.total_cents ?? 0}
                                    debitCards={cards.filter((other) => other.kind === 'debit')}
                                    history={history.filter((payment) => payment.card_id === card.id)}
                                />
                            )}
                            <div className="mt-3 flex justify-end gap-1">
                                <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(card.id)}>
                                    Editar
                                </Button>
                                <ConfirmDelete
                                    title={`¿Eliminar la tarjeta terminada en ${card.last_four}?`}
                                    description="Solo se puede si no tiene movimientos, pagos ni fijos asociados."
                                    onConfirm={() => router.delete(`/cards/${card.id}`, { preserveScroll: true })}
                                />
                            </div>
                        </Section>
                    ),
                )}
            </div>
        </AppLayout>
    );
}

/** Creates a card, or edits the given one. */
function CardForm({ card, onDone }: { card?: Card; onDone?: () => void }) {
    const form = useForm({
        name: card?.name ?? '',
        kind: card?.kind ?? ('debit' as CardKind),
        franchise: card?.franchise ?? ('' as Franchise | ''),
        last_four: card?.last_four ?? '',
        available: amountInput(card?.available_cents),
        expiry_month: card ? String(Number(card.expires_on.slice(5, 7))) : '',
        expiry_year: card?.expires_on.slice(0, 4) ?? '',
        fee_ends_on: card?.fee_ends_on ?? '',
        bank: card?.bank ?? ('' as Bank | ''),
        cutoff_day: card?.cutoff_day ? String(card.cutoff_day) : '',
        payment_day: card?.payment_day ? String(card.payment_day) : '',
    });

    const thisYear = Number(today().slice(0, 4));
    const years = Array.from({ length: 15 }, (_, index) => String(thisYear + index));
    if (card && !years.includes(card.expires_on.slice(0, 4))) years.unshift(card.expires_on.slice(0, 4));

    const example = useJson<Preview>(
        form.data.kind === 'credit' && form.data.cutoff_day && Number(form.data.payment_day) >= 1
            ? previewUrl({
                  purchased_on: today(),
                  cutoff_day: form.data.cutoff_day,
                  payment_day: form.data.payment_day,
              })
            : null,
    );

    function submit(event: { preventDefault(): void }) {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onDone?.();
            },
        };

        if (card) form.put(`/cards/${card.id}`, options);
        else form.post('/cards', options);
    }

    return (
        <form onSubmit={submit} className="grid grid-cols-1 items-start gap-3 sm:grid-cols-3">
            <Field label="Nombre (opcional)" error={form.errors.name}>
                {(id) => (
                    <Input
                        id={id}
                        maxLength={40}
                        placeholder="Nequi, la de las compras…"
                        value={form.data.name}
                        onChange={(event) => form.setData('name', event.target.value)}
                    />
                )}
            </Field>
            <Field label="Tipo de tarjeta" error={form.errors.kind}>
                {(id) => (
                    <Choice
                        id={id}
                        value={form.data.kind}
                        onValueChange={(value) => form.setData('kind', value as CardKind)}
                        options={[
                            { value: 'debit', label: 'Débito o recargable' },
                            { value: 'credit', label: kinds.credit },
                        ]}
                    />
                )}
            </Field>
            <Field label="Banco" error={form.errors.bank}>
                {(id) => (
                    <Choice
                        id={id}
                        placeholder="Elige el banco"
                        value={form.data.bank}
                        onValueChange={(value) => form.setData('bank', value as Bank)}
                        options={(Object.keys(banks) as Bank[]).map((bank) => ({
                            value: bank,
                            label: banks[bank],
                            icon: <BankBadge bank={bank} />,
                        }))}
                    />
                )}
            </Field>
            <Field label="Franquicia" error={form.errors.franchise}>
                {(id) => (
                    <Choice
                        id={id}
                        placeholder="Elige la franquicia"
                        value={form.data.franchise}
                        onValueChange={(value) => form.setData('franchise', value as Franchise)}
                        options={(Object.keys(franchises) as Franchise[]).map((franchise) => ({
                            value: franchise,
                            label: franchises[franchise],
                            icon: <FranchiseLogo franchise={franchise} />,
                        }))}
                    />
                )}
            </Field>
            <Field label="Últimos 4 dígitos" error={form.errors.last_four}>
                {(id) => (
                    <Input
                        id={id}
                        name="last_four"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={4}
                        placeholder="1234"
                        value={form.data.last_four}
                        onChange={(event) => form.setData('last_four', event.target.value.replace(/\D/g, ''))}
                    />
                )}
            </Field>
            <Field label="Monto antes de las compras (COP)" error={form.errors.available}>
                {(id) => (
                    <MoneyInput
                        id={id}
                        name="available"
                        placeholder="1.500.000"
                        value={form.data.available}
                        onChange={(event) => form.setData('available', event.target.value)}
                    />
                )}
            </Field>
            <Field label="Mes de vencimiento" error={form.errors.expiry_month}>
                {(id) => (
                    <Choice
                        id={id}
                        value={form.data.expiry_month}
                        onValueChange={(value) => form.setData('expiry_month', value)}
                        placeholder="Elige el mes"
                        options={months}
                    />
                )}
            </Field>
            <Field label="Año de vencimiento" error={form.errors.expiry_year}>
                {(id) => (
                    <Choice
                        id={id}
                        value={form.data.expiry_year}
                        onValueChange={(value) => form.setData('expiry_year', value)}
                        placeholder="Elige el año"
                        options={years.map((year) => ({ value: year, label: year }))}
                    />
                )}
            </Field>
            <Field label="Fin de la cuota de manejo (opcional)" error={form.errors.fee_ends_on}>
                {(id) => (
                    <Input
                        id={id}
                        type="date"
                        name="fee_ends_on"
                        value={form.data.fee_ends_on}
                        onChange={(event) => form.setData('fee_ends_on', event.target.value)}
                    />
                )}
            </Field>
            {form.data.kind === 'credit' && (
                <>
                    <Field label="Día de corte" error={form.errors.cutoff_day}>
                        {(id) => (
                            <Choice
                                id={id}
                                placeholder="Elige 15 o 30"
                                value={form.data.cutoff_day}
                                onValueChange={(value) =>
                                    // The usual payment day for each cycle, still editable...
                                    form.setData((data) => ({
                                        ...data,
                                        cutoff_day: value,
                                        payment_day: value === '15' ? '3' : '18',
                                    }))
                                }
                                options={[
                                    { value: '15', label: 'Corte el 15' },
                                    { value: '30', label: 'Corte el 30' },
                                ]}
                            />
                        )}
                    </Field>
                    <Field label="Día máximo de pago" error={form.errors.payment_day}>
                        {(id) => (
                            <Input
                                id={id}
                                inputMode="numeric"
                                maxLength={2}
                                value={form.data.payment_day}
                                onChange={(event) => form.setData('payment_day', event.target.value.replace(/\D/g, ''))}
                            />
                        )}
                    </Field>
                    {example?.statement && (
                        <p className="bg-muted rounded-md px-3 py-2 text-sm sm:col-span-3">
                            Lo que compres hoy se factura el {shortDate(example.statement.cutoff_on)} y lo pagas máximo
                            el {shortDate(example.statement.due_on)}.
                        </p>
                    )}
                </>
            )}
            <div className="flex justify-end gap-2 sm:col-span-3">
                {card && (
                    <Button type="button" variant="ghost" onClick={onDone}>
                        Cancelar
                    </Button>
                )}
                <Button type="submit" disabled={form.processing}>
                    {card ? 'Guardar cambios' : 'Agregar tarjeta'}
                </Button>
            </div>
        </form>
    );
}
