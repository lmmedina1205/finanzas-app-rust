import { useId } from 'react';
import type { ReactNode } from 'react';

import { Label } from '@/components/ui/label';

export default function Field({
    label,
    error,
    children,
}: {
    label: string;
    error?: string;
    children: (id: string) => ReactNode;
}) {
    const id = useId();

    return (
        <div className="grid gap-1.5">
            <Label htmlFor={id}>{label}</Label>
            {children(id)}
            {error && <p className="text-destructive text-xs">{error}</p>}
        </div>
    );
}
