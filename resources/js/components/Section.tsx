import type { ReactNode } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function Section({ title, children }: { title?: string; children: ReactNode }) {
    return (
        <Card className="min-w-0 gap-4 py-5">
            {title && (
                <CardHeader className="px-5">
                    <CardTitle className="text-sm">{title}</CardTitle>
                </CardHeader>
            )}
            <CardContent className="px-5">{children}</CardContent>
        </Card>
    );
}
