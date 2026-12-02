import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Line,
    LineChart,
    Pie,
    PieChart,
    ReferenceLine,
    XAxis,
    YAxis,
} from 'recharts';

import Section from '@/components/Section';
import {
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';

import { categories, money } from '../finance';
import type { Category } from '../finance';

export interface MonthTotals {
    month: string;
    income: number;
    expense: number;
}

const flows = {
    income: { label: 'Ingresos', color: '#047857' },
    expense: { label: 'Gastos', color: '#dc2626' },
} satisfies ChartConfig;

const result = { net: { label: 'Resultado del mes', color: '#0f172a' } } satisfies ChartConfig;

const palette = ['#047857', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b'];

const monthLabel = (month: string) => new Date(`${month}-01T00:00:00`).toLocaleDateString('es', { month: 'short' });

const compact = new Intl.NumberFormat('es-CO', { notation: 'compact', maximumFractionDigits: 1 });
const axisMoney = (cents: number) => compact.format(cents / 100);

function tooltip(config: ChartConfig) {
    return (
        <ChartTooltip
            content={
                <ChartTooltipContent
                    formatter={(value, name) => (
                        <div className="flex w-full justify-between gap-4">
                            <span className="text-muted-foreground">{config[String(name)]?.label ?? name}</span>
                            <span className="font-medium tabular-nums">{money(Number(value))}</span>
                        </div>
                    )}
                />
            }
        />
    );
}

export default function PerformanceCharts({
    history,
    spending,
}: {
    history: MonthTotals[];
    spending: { category: Category; spent: number }[];
}) {
    const nets = history.map((row) => ({ month: row.month, net: row.income - row.expense }));
    const slices = spending
        .filter((row) => row.spent > 0)
        .map((row, index) => ({
            name: categories[row.category].label,
            value: row.spent,
            color: palette[index % palette.length],
        }));
    const total = slices.reduce((sum, slice) => sum + slice.value, 0);

    return (
        <div className="grid items-start gap-6 lg:grid-cols-2">
            <Section title="Ingresos y gastos (6 meses)">
                <ChartContainer config={flows} className="h-60 w-full">
                    <BarChart accessibilityLayer data={history}>
                        <CartesianGrid vertical={false} />
                        <XAxis dataKey="month" tickFormatter={monthLabel} tickLine={false} axisLine={false} />
                        <YAxis tickFormatter={axisMoney} tickLine={false} axisLine={false} width={56} />
                        {tooltip(flows)}
                        <ChartLegend content={<ChartLegendContent />} />
                        <Bar dataKey="income" fill="var(--color-income)" radius={4} />
                        <Bar dataKey="expense" fill="var(--color-expense)" radius={4} />
                    </BarChart>
                </ChartContainer>
            </Section>

            <Section title="Resultado por mes (ingresos − gastos)">
                <ChartContainer config={result} className="h-60 w-full">
                    <LineChart accessibilityLayer data={nets} margin={{ top: 8, right: 8 }}>
                        <CartesianGrid vertical={false} />
                        <XAxis dataKey="month" tickFormatter={monthLabel} tickLine={false} axisLine={false} />
                        <YAxis tickFormatter={axisMoney} tickLine={false} axisLine={false} width={56} />
                        <ReferenceLine y={0} stroke="#94a3b8" />
                        {tooltip(result)}
                        <Line dataKey="net" stroke="var(--color-net)" strokeWidth={2} dot />
                    </LineChart>
                </ChartContainer>
            </Section>

            {slices.length > 0 && (
                <div className="lg:col-span-2">
                    <Section title="En qué se fue la plata este mes">
                        <div className="grid items-center gap-4 sm:grid-cols-2">
                            <ChartContainer config={{}} className="h-52 w-full">
                                <PieChart>
                                    {tooltip(Object.fromEntries(slices.map((s) => [s.name, { label: s.name }])))}
                                    <Pie data={slices} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>
                                        {slices.map((slice) => (
                                            <Cell key={slice.name} fill={slice.color} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ChartContainer>
                            <ul className="space-y-2 text-sm">
                                {slices.map((slice) => (
                                    <li key={slice.name} className="flex items-center gap-2">
                                        <span className="size-3 rounded-sm" style={{ background: slice.color }} />
                                        <span className="flex-1">{slice.name}</span>
                                        <span className="tabular-nums">{money(slice.value)}</span>
                                        <span className="w-12 text-right text-slate-500 tabular-nums">
                                            {Math.round((slice.value / total) * 100)} %
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </Section>
                </div>
            )}
        </div>
    );
}
