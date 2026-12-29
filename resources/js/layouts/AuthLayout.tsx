import { Head } from '@inertiajs/react';
import type { ReactNode } from 'react';

import { Card, CardContent } from '@/components/ui/card';

export default function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
            <Head title={title} />
            <main className="w-full max-w-sm">
                <Card>
                    <CardContent>
                        <p className="text-sm font-semibold text-positive">Finanzas</p>
                        <h1 className="mb-5 font-display text-3xl font-bold tracking-tight text-foreground">{title}</h1>
                        {children}
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
