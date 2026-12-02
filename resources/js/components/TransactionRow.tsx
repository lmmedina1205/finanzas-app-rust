import type { ReactNode } from 'react';

import { categories, money, shortDate, usd } from '../finance';
import type { Transaction } from '../finance';

export default function TransactionRow({ transaction, children }: { transaction: Transaction; children?: ReactNode }) {
    const income = transaction.kind === 'income';

    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{transaction.description}</p>
                <p className="text-xs text-slate-500">
                    {categories[transaction.category].label} · {shortDate(transaction.occurred_on)}
                    {transaction.installment_number !== null && ` · Cuota ${transaction.installment_number}`}
                    {transaction.usd_cents !== null && ` · Pagado ${usd(transaction.usd_cents)}`}
                </p>
            </div>
            <span className={`text-sm font-semibold tabular-nums ${income ? 'text-emerald-700' : 'text-red-600'}`}>
                {income ? '+' : '−'}
                {money(transaction.amount_cents)}
            </span>
            {children}
        </div>
    );
}
