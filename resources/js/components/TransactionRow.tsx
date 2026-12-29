import type { ReactNode } from 'react';

import { money, shortDate, usd } from '../finance';
import type { Plan, Transaction } from '../finance';
import { useCategories } from '../hooks/use-categories';

/** With a plan, the row stands for the whole purchase; otherwise for the one charge. */
export default function TransactionRow({
    transaction,
    plan,
    children,
}: {
    transaction: Transaction;
    plan?: Plan;
    children?: ReactNode;
}) {
    const categories = useCategories();
    const income = transaction.kind === 'income';
    const date = plan ? (transaction.purchased_on ?? transaction.occurred_on) : transaction.occurred_on;

    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
            {categories.mark(transaction.category)}
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{transaction.description}</p>
                <p className="text-sm text-muted-foreground">
                    {categories.name(transaction.category)} · {shortDate(date)}
                    {!plan && transaction.installment_number !== null && ` · Cuota ${transaction.installment_number}`}
                    {transaction.usd_cents !== null && ` · Pagado ${usd(transaction.usd_cents)}`}
                </p>
                {plan && (
                    <p className="text-sm text-muted-foreground">
                        {plan.installments} cuotas {plan.annual_rate_bp === null ? 'sin' : 'con'} intereses · la
                        primera, {money(transaction.amount_cents)}, se factura el {shortDate(transaction.occurred_on)}
                    </p>
                )}
            </div>
            <span className={`text-sm font-semibold tabular-nums ${income ? 'text-positive' : 'text-destructive'}`}>
                {income ? '+' : '−'}
                {money(plan ? plan.total_cents : transaction.amount_cents)}
            </span>
            {children && <div className="flex w-full justify-end sm:w-auto">{children}</div>}
        </div>
    );
}
