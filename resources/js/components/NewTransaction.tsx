import { Plus } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

import TransactionForm from './TransactionForm';

/** The floating button that records a movement from any page. */
export default function NewTransaction() {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    size="icon"
                    aria-label="Nuevo movimiento"
                    title="Nuevo movimiento"
                    className="fixed right-5 bottom-[calc(env(safe-area-inset-bottom)+1.25rem)] z-30 size-14 rounded-full shadow-lg"
                >
                    <Plus className="size-7" />
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader className="text-left">
                    <DialogTitle>Nuevo movimiento</DialogTitle>
                    <DialogDescription>Registra un gasto o un ingreso.</DialogDescription>
                </DialogHeader>
                <TransactionForm onDone={() => setOpen(false)} />
            </DialogContent>
        </Dialog>
    );
}
