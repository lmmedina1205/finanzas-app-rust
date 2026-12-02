import { Link, router } from '@inertiajs/react';
import { useState } from 'react';

import Choice from '@/components/Choice';
import ConfirmDelete from '@/components/ConfirmDelete';
import Section from '@/components/Section';
import { Button } from '@/components/ui/button';

import TransactionForm from '../../components/TransactionForm';
import TransactionRow from '../../components/TransactionRow';
import { categories, categoriesOf, categoryOptions } from '../../finance';
import type { Category, Kind, Transaction } from '../../finance';
import AppLayout from '../../layouts/AppLayout';

interface Props {
    transactions: {
        data: Transaction[];
        current_page: number;
        last_page: number;
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    filters: { kind: Kind | null; category: Category | null };
}

export default function Index({ transactions, filters }: Props) {
    const [editing, setEditing] = useState<number | null>(null);

    function filter(changes: Partial<Props['filters']>) {
        const query = Object.entries({ ...filters, ...changes }).filter(([, value]) => value);
        router.get('/transactions', Object.fromEntries(query) as Record<string, string>, { preserveState: true });
    }

    function destroy(transaction: Transaction) {
        router.delete(`/transactions/${transaction.id}`, { preserveScroll: true });
    }

    const options = filters.kind ? categoriesOf(filters.kind) : (Object.keys(categories) as Category[]);

    return (
        <AppLayout title="Movimientos">
            <h1 className="text-xl font-semibold text-slate-900">Movimientos</h1>

            <Section title="Nuevo movimiento">
                <TransactionForm />
            </Section>

            <Section>
                <div className="mb-2 flex flex-wrap gap-3">
                    <Choice
                        label="Filtrar por tipo"
                        className="w-44"
                        value={filters.kind ?? 'all'}
                        onValueChange={(value) =>
                            filter({ kind: value === 'all' ? null : (value as Kind), category: null })
                        }
                        options={[
                            { value: 'all', label: 'Todos los tipos' },
                            { value: 'income', label: 'Ingresos' },
                            { value: 'expense', label: 'Gastos' },
                        ]}
                    />
                    <Choice
                        label="Filtrar por categoría"
                        className="w-52"
                        value={filters.category ?? 'all'}
                        onValueChange={(value) => filter({ category: value === 'all' ? null : (value as Category) })}
                        options={[{ value: 'all', label: 'Todas las categorías' }, ...categoryOptions(options)]}
                    />
                </div>

                {transactions.data.length === 0 && (
                    <p className="py-4 text-sm text-slate-500">No hay movimientos para mostrar.</p>
                )}

                <div className="divide-y divide-slate-100">
                    {transactions.data.map((transaction) =>
                        editing === transaction.id ? (
                            <div key={transaction.id} className="py-4">
                                <TransactionForm transaction={transaction} onDone={() => setEditing(null)} />
                            </div>
                        ) : (
                            <TransactionRow key={transaction.id} transaction={transaction}>
                                {transaction.installment_plan_id === null ? (
                                    <div className="flex gap-1">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setEditing(transaction.id)}
                                        >
                                            Editar
                                        </Button>
                                        <ConfirmDelete
                                            title={`¿Eliminar "${transaction.description}"?`}
                                            onConfirm={() => destroy(transaction)}
                                        />
                                    </div>
                                ) : (
                                    <Button asChild variant="ghost" size="sm">
                                        <Link href="/budgets">Ver compra</Link>
                                    </Button>
                                )}
                            </TransactionRow>
                        ),
                    )}
                </div>

                {transactions.last_page > 1 && (
                    <nav className="mt-4 flex items-center justify-between text-sm">
                        {transactions.prev_page_url ? (
                            <Button asChild variant="outline" size="sm">
                                <Link href={transactions.prev_page_url}>← Anterior</Link>
                            </Button>
                        ) : (
                            <span />
                        )}
                        <span className="text-slate-500">
                            Página {transactions.current_page} de {transactions.last_page}
                        </span>
                        {transactions.next_page_url ? (
                            <Button asChild variant="outline" size="sm">
                                <Link href={transactions.next_page_url}>Siguiente →</Link>
                            </Button>
                        ) : (
                            <span />
                        )}
                    </nav>
                )}
            </Section>
        </AppLayout>
    );
}
