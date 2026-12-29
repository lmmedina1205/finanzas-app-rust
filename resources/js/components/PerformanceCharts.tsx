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

import { money } from '../finance';
import type { Category } from '../finance';
import { useCategories } from '../hooks/use-categories';

export interface MonthTotals {
    month: string;
    income: number;
    expense: number;
}

const flows = {
    income: { label: 'Ingresos', theme: { light: '#047857', dark: '#34d399' } },
    expense: { label: 'Gastos', theme: { light: '#dc2626', dark: '#f87171' } },
} satisfies ChartConfig;

const result = {
    net: { label: 'Resultado del mes', theme: { light: '#0f172a', dark: '#e2e8f0' } },
} satisfies ChartConfig;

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
    const categories = useCategories();
    const nets = history.map((row) => ({ month: row.month, net: row.income - row.expense }));
    const slices = spending
        .filter((row) => row.spent > 0)
        .map((row) => ({
            key: row.category,
            name: categories.name(row.category),
            value: row.spent,
            color: categories.color(row.category),
        }));
    const total = slices.reduce((sum, slice) => sum + slice.value, 0);

    return (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <Section title="Ingresos y gastos (6 meses)">
                <ChartContainer config={flows} className="aspect-auto h-60 w-full min-w-0">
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
                <ChartContainer config={result} className="aspect-auto h-60 w-full min-w-0">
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
                <div className="min-w-0 lg:col-span-2">
                    <Section title="En qué se fue la plata este mes">
                        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
                            <ChartContainer config={{}} className="aspect-auto h-52 w-full min-w-0">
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
                                        {categories.mark(slice.key, 'size-6')}
                                        <span className="flex-1">{slice.name}</span>
                                        <span className="tabular-nums">{money(slice.value)}</span>
                                        <span className="w-12 text-right text-muted-foreground tabular-nums">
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
