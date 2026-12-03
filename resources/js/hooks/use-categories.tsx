import { usePage } from '@inertiajs/react';

import CategoryIcon from '../components/CategoryIcon';

import type { Category, CategoryInfo, Kind } from '../finance';

/** The user's categories, shared with every page. */
export function useCategories() {
    const { categories } = usePage<{ categories: CategoryInfo[] }>().props;
    const find = (key: Category) => categories.find((category) => category.key === key);
    const ofKind = (kind?: Kind | null) => categories.filter((category) => !kind || category.kind === kind);

    return {
        all: categories,
        ofKind,
        name: (key: Category) => find(key)?.name ?? 'Sin categoría',
        color: (key: Category) => find(key)?.color ?? '#94a3b8',
        mark: (key: Category, className?: string) => (
            <CategoryIcon icon={find(key)?.icon ?? 'tag'} color={find(key)?.color ?? '#94a3b8'} className={className} />
        ),
        options: (kind?: Kind | null) =>
            ofKind(kind).map((category) => ({
                value: category.key,
                label: category.name,
                icon: <CategoryIcon icon={category.icon} color={category.color} className="size-5" />,
            })),
        first: (kind: Kind) => ofKind(kind)[0]?.key ?? '',
    };
}
