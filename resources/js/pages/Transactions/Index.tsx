import { Link, router } from '@inertiajs/react';
import { useState } from 'react';

import Choice from '@/components/Choice';
import ConfirmDelete from '@/components/ConfirmDelete';
import Section from '@/components/Section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import TransactionForm from '../../components/TransactionForm';
import TransactionRow from '../../components/TransactionRow';
import type { Category, Kind, Plan, Transaction } from '../../finance';
import { useCategories } from '../../hooks/use-categories';
import AppLayout from '../../layouts/AppLayout';

interface Props {
    transactions: {
        data: Transaction[];
        current_page: number;
        last_page: number;
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    filters: {
        kind: Kind | null;
        category: Category | null;
        q: string | null;
        from: string | null;
        to: string | null;
    };
    plans: Plan[];
}

export default function Index({ transactions, filters, plans }: Props) {
    const [editing, setEditing] = useState<number | null>(null);

    function filter(changes: Partial<Props['filters']>) {
        const query = Object.entries({ ...filters, ...changes }).filter(([, value]) => value);
        router.get('/transactions', Object.fromEntries(query) as Record<string, string>, { preserveState: true });
    }

    function destroy(transaction: Transaction) {
        router.delete(`/transactions/${transaction.id}`, { preserveScroll: true });
    }

    const categories = useCategories();
    const exportUrl = `/transactions/export?${new URLSearchParams(
        Object.entries(filters).filter(([, value]) => value) as [string, string][],
    )}`;

    return (
        <AppLayout title="Movimientos">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Movimientos</h1>

            <Section>
                <form
                    role="search"
                    className="mb-3 flex flex-wrap items-center gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        const text = new FormData(event.currentTarget).get('q');
                        filter({ q: typeof text === 'string' && text ? text : null });
                    }}
                >
                    <Input
                        key={filters.q ?? ''}
                        name="q"
                        type="search"
                        aria-label="Buscar por descripción"
                        placeholder="Buscar por descripción"
                        defaultValue={filters.q ?? ''}
                        className="w-full sm:w-64"
                    />
                    <Input
                        type="date"
                        aria-label="Desde"
                        className="w-auto"
                        value={filters.from ?? ''}
                        onChange={(event) => filter({ from: event.target.value || null })}
                    />
                    <Input
                        type="date"
                        aria-label="Hasta"
                        className="w-auto"
                        value={filters.to ?? ''}
                        onChange={(event) => filter({ to: event.target.value || null })}
                    />
                    <Button type="submit" variant="secondary">
                        Buscar
                    </Button>
                    <Button asChild variant="outline" className="sm:ml-auto">
                        <a href={exportUrl} download>
                            Descargar CSV
                        </a>
                    </Button>
                </form>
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
                        options={[{ value: 'all', label: 'Todas las categorías' }, ...categories.options(filters.kind)]}
                    />
                </div>

                {transactions.data.length === 0 && (
                    <p className="py-4 text-sm text-muted-foreground">
                        {Object.values(filters).some(Boolean)
                            ? 'Ningún movimiento coincide con esos filtros. Quita alguno para ver más.'
                            : 'Aún no hay movimientos. Agrega el primero con el botón +.'}
                    </p>
                )}

                <div className="divide-y divide-border">
                    {transactions.data.map((transaction) =>
                        editing === transaction.id ? (
                            <div key={transaction.id} className="py-4">
                                <TransactionForm transaction={transaction} onDone={() => setEditing(null)} />
                            </div>
                        ) : (
                            <TransactionRow
                                key={transaction.id}
                                transaction={transaction}
                                plan={plans.find((plan) => plan.id === transaction.installment_plan_id)}
                            >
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
                                            description="Tu saldo y tus informes se recalculan sin este movimiento."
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
                        <span className="text-muted-foreground">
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
