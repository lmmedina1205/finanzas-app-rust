import { useForm, usePage } from '@inertiajs/react';

import Choice from '@/components/Choice';
import Field from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { bankRate, banks, statementFor } from '../billing';
import type { BankRate } from '../billing';
import { amountInput, cardLabel, categoriesOf, categoryOptions, money, shortDate, today } from '../finance';
import type { CardSummary, Category, Currency, Kind, Transaction } from '../finance';

/** An estimate in cents while typing; the server computes the charges that are saved. */
function installmentPreview(amount: number, count: number, interest: string, annualRate: number, method: string) {
    if (!(amount > 0) || count < 2 || !interest || (interest === 'charged' && !(annualRate > 0))) return null;

    const total = Math.round(amount * 100);
    if (interest === 'free') {
        const share = Math.round(total / count);
        return { first: share, last: share, interest: 0 };
    }

    const monthly = (1 + annualRate / 100) ** (1 / 12) - 1;
    if (method === 'fixed_payment') {
        const payment = Math.round((total * monthly) / (1 - (1 + monthly) ** -count));
        return { first: payment, last: payment, interest: payment * count - total };
    }

    const capital = total / count;
    return {
        first: Math.round(capital + total * monthly),
        last: Math.round(capital * (1 + monthly)),
        interest: Math.round((total * monthly * (count + 1)) / 2),
    };
}

/** Creates a transaction, or edits the given one. */
export default function TransactionForm({ transaction, onDone }: { transaction?: Transaction; onDone?: () => void }) {
    // Rates arrive after the page, so they may still be missing...
    const { cards, bankRates } = usePage<{ cards: CardSummary[]; bankRates?: BankRate[] }>().props;
    const form = useForm({
        kind: transaction?.kind ?? ('expense' as Kind),
        category: transaction?.category ?? ('food' as Category),
        amount: transaction ? amountInput(transaction.usd_cents ?? transaction.amount_cents) : '',
        currency: transaction?.currency ?? ('cop' as Currency),
        exchange_rate: amountInput(transaction?.exchange_rate_cents),
        description: transaction?.description ?? '',
        occurred_on: transaction?.occurred_on ?? today(),
        card_id: transaction?.card_id ? String(transaction.card_id) : '',
        installments: '1',
        first_charge_on: '',
        interest: '',
        annual_rate: '',
        method: 'fixed_capital',
    });

    const paysInDollars = form.data.kind === 'expense' && form.data.currency === 'usd';
    const card = cards.find((card) => String(card.id) === form.data.card_id);
    const canDefer = !transaction && form.data.kind === 'expense' && card?.kind === 'credit' && !paysInDollars;
    const installments = canDefer ? Number(form.data.installments) : 1;
    // A preview only: the server does the exact conversion...
    const decimal = (text: string) =>
        Number(
            text.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(text) ? text.replaceAll('.', '').replace(',', '.') : text,
        );
    const converted = paysInDollars ? decimal(form.data.amount) * decimal(form.data.exchange_rate) : 0;

    const statement =
        form.data.kind === 'expense' && card?.kind === 'credit' && card.cutoff_day && card.payment_day
            ? statementFor(form.data.occurred_on || today(), card.cutoff_day, card.payment_day)
            : null;
    const average = bankRate(bankRates, card?.bank, installments);
    const preview = installmentPreview(
        decimal(form.data.amount),
        installments,
        form.data.interest,
        form.data.annual_rate ? Number(form.data.annual_rate.replace(',', '.')) : (average?.rate_bp ?? 0) / 100,
        form.data.method,
    );

    function submit(event: { preventDefault(): void }) {
        event.preventDefault();
        // Instalment fields left over from another choice must not be sent...
        form.transform((data) => ({
            ...data,
            card_id: data.kind === 'expense' ? data.card_id : '',
            installments: canDefer ? data.installments : '1',
            first_charge_on: canDefer && data.installments !== '1' ? data.first_charge_on : '',
            interest: canDefer && data.installments !== '1' ? data.interest : '',
            annual_rate: data.interest === 'charged' ? data.annual_rate : '',
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset(
                    'amount',
                    'description',
                    'exchange_rate',
                    'installments',
                    'first_charge_on',
                    'interest',
                    'annual_rate',
                );
                onDone?.();
            },
        };

        if (transaction) form.put(`/transactions/${transaction.id}`, options);
        else form.post('/transactions', options);
    }

    return (
        <form onSubmit={submit} className="grid items-start gap-3 sm:grid-cols-3">
            <Field label="Tipo" error={form.errors.kind}>
                {(id) => (
                    <Choice
                        id={id}
                        name="kind"
                        value={form.data.kind}
                        onValueChange={(value) => {
                            const kind = value as Kind;
                            form.setData((data) => ({ ...data, kind, category: categoriesOf(kind)[0] }));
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
                        name="category"
                        value={form.data.category}
                        onValueChange={(value) => form.setData('category', value as Category)}
                        options={categoryOptions(categoriesOf(form.data.kind))}
                    />
                )}
            </Field>
            {form.data.kind === 'expense' && (
                <Field label="¿En qué moneda pagaste?" error={form.errors.currency}>
                    {(id) => (
                        <Choice
                            id={id}
                            name="currency"
                            value={form.data.currency}
                            onValueChange={(value) => form.setData('currency', value as Currency)}
                            options={[
                                { value: 'cop', label: 'Pesos colombianos (COP)' },
                                { value: 'usd', label: 'Dólares (USD)' },
                            ]}
                        />
                    )}
                </Field>
            )}
            <Field label={paysInDollars ? 'Monto en dólares' : 'Monto en pesos'} error={form.errors.amount}>
                {(id) => (
                    <Input
                        id={id}
                        name="amount"
                        inputMode="decimal"
                        placeholder={paysInDollars ? '10,50' : '50.000'}
                        value={form.data.amount}
                        onChange={(event) => form.setData('amount', event.target.value)}
                    />
                )}
            </Field>
            {paysInDollars && (
                <Field label="Tasa (pesos por 1 dólar)" error={form.errors.exchange_rate}>
                    {(id) => (
                        <>
                            <Input
                                id={id}
                                name="exchange_rate"
                                inputMode="decimal"
                                placeholder="4.000"
                                value={form.data.exchange_rate}
                                onChange={(event) => form.setData('exchange_rate', event.target.value)}
                            />
                            {converted > 0 && (
                                <p className="text-muted-foreground text-xs">
                                    Equivale a {money(Math.round(converted * 100))}
                                </p>
                            )}
                        </>
                    )}
                </Field>
            )}
            <Field label="Descripción" error={form.errors.description}>
                {(id) => (
                    <Input
                        id={id}
                        name="description"
                        maxLength={120}
                        value={form.data.description}
                        onChange={(event) => form.setData('description', event.target.value)}
                    />
                )}
            </Field>
            <Field label="Fecha" error={form.errors.occurred_on}>
                {(id) => (
                    <Input
                        id={id}
                        type="date"
                        name="occurred_on"
                        value={form.data.occurred_on}
                        onChange={(event) => form.setData('occurred_on', event.target.value)}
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
                                ...cards.map((card) => ({
                                    value: String(card.id),
                                    label: cardLabel(card),
                                })),
                            ]}
                        />
                    )}
                </Field>
            )}
            {canDefer && (
                <Field label="Número de cuotas" error={form.errors.installments}>
                    {(id) => (
                        <>
                            <Choice
                                id={id}
                                value={form.data.installments}
                                onValueChange={(value) => form.setData('installments', value)}
                                options={[1, 2, 3, 4, 5, 6, 9, 10, 12, 18, 24, 36, 48].map((count) => ({
                                    value: String(count),
                                    label: count === 1 ? '1 (pago único)' : `${count} cuotas`,
                                }))}
                            />
                        </>
                    )}
                </Field>
            )}
            {installments > 1 && (
                <Field label="¿Con intereses?" error={form.errors.interest}>
                    {(id) => (
                        <Choice
                            id={id}
                            placeholder="Elige una opción"
                            value={form.data.interest}
                            onValueChange={(value) => form.setData('interest', value)}
                            options={[
                                { value: 'free', label: 'Sin intereses' },
                                { value: 'charged', label: 'Con intereses' },
                            ]}
                        />
                    )}
                </Field>
            )}
            {installments > 1 && form.data.interest === 'charged' && (
                <>
                    <Field label="Tasa efectiva anual (%)" error={form.errors.annual_rate}>
                        {(id) => (
                            <>
                                <Input
                                    id={id}
                                    inputMode="decimal"
                                    placeholder={average ? (average.rate_bp / 100).toLocaleString('es-CO') : '26,5'}
                                    value={form.data.annual_rate}
                                    onChange={(event) => form.setData('annual_rate', event.target.value)}
                                />
                                <p className="text-muted-foreground text-xs">
                                    {average && card?.bank
                                        ? `Vacío usa el promedio de ${banks[card.bank]} para este plazo: ${(average.rate_bp / 100).toLocaleString('es-CO')} % (semana del ${shortDate(average.week)}).`
                                        : 'Está en tu extracto o comprobante.'}
                                </p>
                            </>
                        )}
                    </Field>
                    <Field label="Cómo cobra el banco" error={form.errors.method}>
                        {(id) => (
                            <Choice
                                id={id}
                                value={form.data.method}
                                onValueChange={(value) => form.setData('method', value)}
                                options={[
                                    { value: 'fixed_capital', label: 'Capital fijo (la cuota baja)' },
                                    { value: 'fixed_payment', label: 'Cuota fija' },
                                ]}
                            />
                        )}
                    </Field>
                </>
            )}
            {installments > 1 && !statement && (
                <Field label="Fecha de la primera cuota" error={form.errors.first_charge_on}>
                    {(id) => (
                        <Input
                            id={id}
                            type="date"
                            min={form.data.occurred_on}
                            value={form.data.first_charge_on || form.data.occurred_on}
                            onChange={(event) => form.setData('first_charge_on', event.target.value)}
                        />
                    )}
                </Field>
            )}
            {statement && (
                <p className="bg-muted rounded-md px-3 py-2 text-sm sm:col-span-3">
                    {installments > 1 ? 'La primera cuota se factura' : 'Se factura'} el {shortDate(statement.cutoffOn)}{' '}
                    y la pagas máximo el {shortDate(statement.dueOn)}.
                </p>
            )}
            {preview && (
                <p className="bg-muted rounded-md px-3 py-2 text-sm sm:col-span-3">
                    {preview.first === preview.last
                        ? `${installments} cuotas de ${money(preview.first)}`
                        : `Primera cuota ${money(preview.first)}, última ${money(preview.last)}`}
                    {preview.interest > 0 && ` · intereses aproximados ${money(preview.interest)}`}
                </p>
            )}
            <div className="flex justify-end gap-2 sm:col-span-3">
                <Button type="submit" className="w-full sm:w-auto" disabled={form.processing}>
                    {transaction ? 'Guardar cambios' : 'Agregar'}
                </Button>
                {transaction && (
                    <Button type="button" variant="ghost" onClick={onDone}>
                        Cancelar
                    </Button>
                )}
            </div>
        </form>
    );
}
