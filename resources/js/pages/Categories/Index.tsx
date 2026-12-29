import { Link, router, useForm } from '@inertiajs/react';
import { ChartColumn, EllipsisVertical, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';

import CategoryIcon, { icons } from '@/components/CategoryIcon';
import type { IconName } from '@/components/CategoryIcon';
import Choice from '@/components/Choice';
import Field from '@/components/Field';
import Section from '@/components/Section';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';

import type { CategoryInfo, Kind } from '../../finance';
import { useCategories } from '../../hooks/use-categories';
import AppLayout from '../../layouts/AppLayout';

const groups: { kind: Kind; title: string }[] = [
    { kind: 'expense', title: 'Categorías de gastos' },
    { kind: 'income', title: 'Categorías de ingresos' },
];

export default function Index() {
    const { ofKind } = useCategories();
    const [editing, setEditing] = useState<number | null>(null);
    const [removing, setRemoving] = useState<number | null>(null);

    return (
        <AppLayout title="Categorías">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Categorías</h1>

            <Section title="Nueva categoría">
                <CategoryForm />
            </Section>

            {groups.map((group) => (
                <Section key={group.kind} title={group.title}>
                    <ul className="divide-y divide-border">
                        {ofKind(group.kind).map((category) => (
                            <li key={category.id} className="py-2">
                                {editing === category.id ? (
                                    <CategoryForm category={category} onDone={() => setEditing(null)} />
                                ) : (
                                    <div className="flex items-center gap-3">
                                        <CategoryIcon icon={category.icon} color={category.color} />
                                        <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                                            {category.name}
                                        </span>
                                        <DropdownMenu modal={false}>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="max-md:size-11"
                                                    aria-label={`Acciones de ${category.name}`}
                                                >
                                                    <EllipsisVertical />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="min-w-40">
                                                {group.kind === 'expense' && (
                                                    <DropdownMenuItem asChild className="max-md:py-3">
                                                        <Link href={`/reports?category=${category.key}`}>
                                                            <ChartColumn />
                                                            Informe
                                                        </Link>
                                                    </DropdownMenuItem>
                                                )}
                                                <DropdownMenuItem
                                                    className="max-md:py-3"
                                                    onSelect={() => setEditing(category.id)}
                                                >
                                                    <Pencil />
                                                    Editar
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    variant="destructive"
                                                    className="max-md:py-3"
                                                    onSelect={() => setRemoving(category.id)}
                                                >
                                                    <Trash2 />
                                                    Eliminar
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                )}
                                {removing === category.id && (
                                    <Removal category={category} onDone={() => setRemoving(null)} />
                                )}
                            </li>
                        ))}
                    </ul>
                </Section>
            ))}
        </AppLayout>
    );
}

/** Creates a category, or edits the given one. */
function CategoryForm({ category, onDone }: { category?: CategoryInfo; onDone?: () => void }) {
    const form = useForm({
        name: category?.name ?? '',
        kind: category?.kind ?? ('expense' as Kind),
        color: category?.color ?? '#0ea5e9',
        icon: category?.icon ?? 'tag',
    });

    function submit(event: { preventDefault(): void }) {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onDone?.();
            },
        };

        if (category) form.put(`/categories/${category.id}`, options);
        else form.post('/categories', options);
    }

    return (
        <form onSubmit={submit} className="grid grid-cols-1 items-start gap-3 sm:grid-cols-4">
            <Field label="Nombre" error={form.errors.name}>
                {(id) => (
                    <Input
                        id={id}
                        maxLength={30}
                        value={form.data.name}
                        onChange={(event) => form.setData('name', event.target.value)}
                    />
                )}
            </Field>
            {!category && (
                <Field label="Para" error={form.errors.kind}>
                    {(id) => (
                        <Choice
                            id={id}
                            value={form.data.kind}
                            onValueChange={(value) => form.setData('kind', value as Kind)}
                            options={[
                                { value: 'expense', label: 'Gastos' },
                                { value: 'income', label: 'Ingresos' },
                            ]}
                        />
                    )}
                </Field>
            )}
            <Field label="Color" error={form.errors.color}>
                {(id) => (
                    <Input
                        id={id}
                        type="color"
                        value={form.data.color}
                        onChange={(event) => form.setData('color', event.target.value)}
                    />
                )}
            </Field>
            <fieldset className="sm:col-span-4">
                <legend className="mb-1.5 text-sm font-medium">Icono</legend>
                <div className="flex flex-wrap gap-2">
                    {(Object.keys(icons) as IconName[]).map((name) => (
                        <button
                            key={name}
                            type="button"
                            title={icons[name].label}
                            aria-label={icons[name].label}
                            aria-pressed={form.data.icon === name}
                            onClick={() => form.setData('icon', name)}
                            className={`rounded-full p-0.5 ring-2 ${form.data.icon === name ? 'ring-foreground' : 'ring-transparent'}`}
                        >
                            <CategoryIcon
                                icon={name}
                                color={form.data.icon === name ? form.data.color : '#94a3b8'}
                                className="size-10 sm:size-9"
                            />
                        </button>
                    ))}
                </div>
                {form.errors.icon && <p className="text-destructive mt-1 text-sm">{form.errors.icon}</p>}
            </fieldset>
            <div className="flex justify-end gap-2 sm:col-span-4">
                <Button type="submit" disabled={form.processing}>
                    {category ? 'Guardar' : 'Crear'}
                </Button>
                {category && (
                    <Button type="button" variant="ghost" onClick={onDone}>
                        Cancelar
                    </Button>
                )}
            </div>
        </form>
    );
}

function Removal({ category, onDone }: { category: CategoryInfo; onDone: () => void }) {
    const { options } = useCategories();
    const others = options(category.kind).filter((option) => option.value !== category.key);
    const [target, setTarget] = useState('');
    const [error, setError] = useState<string>();

    return (
        <div className="bg-muted mt-2 space-y-3 rounded-lg p-3">
            <Field label={`Pasar lo que tenga "${category.name}" a`} error={error}>
                {(id) => (
                    <Choice
                        id={id}
                        placeholder="Elige una categoría"
                        value={target}
                        onValueChange={setTarget}
                        options={others}
                    />
                )}
            </Field>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={onDone}>
                    Cancelar
                </Button>
                <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() =>
                        router.delete(`/categories/${category.id}`, {
                            data: { move_to: target },
                            preserveScroll: true,
                            onError: (errors) => setError(errors.move_to),
                            onSuccess: onDone,
                        })
                    }
                >
                    Eliminar categoría
                </Button>
            </div>
        </div>
    );
}
