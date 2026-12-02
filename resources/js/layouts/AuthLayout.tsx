import { Head } from '@inertiajs/react';
import type { ReactNode } from 'react';

import { Card, CardContent } from '@/components/ui/card';

export default function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-700">
            <Head title={title} />
            <main className="w-full max-w-sm">
                <Card>
                    <CardContent>
                        <p className="text-sm font-semibold text-emerald-800">Finanzas</p>
                        <h1 className="mb-5 text-xl font-semibold text-slate-900">{title}</h1>
                        {children}
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
