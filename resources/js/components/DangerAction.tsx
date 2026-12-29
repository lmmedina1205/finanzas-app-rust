import { Form } from '@inertiajs/react';
import { useState } from 'react';

import Field from '@/components/Field';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

/** An irreversible action that asks for the password before it runs. */
export default function DangerAction({
    action,
    trigger,
    title,
    description,
    confirm,
    word,
}: {
    action: string;
    trigger: string;
    title: string;
    description: string;
    confirm: string;
    word: string;
}) {
    const [open, setOpen] = useState(false);
    const [typed, setTyped] = useState('');

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                setTyped('');
            }}
        >
            <DialogTrigger asChild>
                <Button type="button" variant="destructive">
                    {trigger}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>
                        {description} Para confirmar, escribe {word} y tu contraseña.
                    </DialogDescription>
                </DialogHeader>
                <Form
                    action={action}
                    method="delete"
                    resetOnError
                    onSuccess={() => setOpen(false)}
                    className="space-y-4"
                >
                    {({ errors, processing }) => (
                        <>
                            <Field label={`Escribe ${word}`}>
                                {(id) => (
                                    <Input
                                        id={id}
                                        value={typed}
                                        onChange={(event) => setTyped(event.target.value)}
                                        autoComplete="off"
                                    />
                                )}
                            </Field>
                            <Field label="Contraseña" error={errors.current_password}>
                                {(id) => (
                                    <Input
                                        id={id}
                                        type="password"
                                        name="current_password"
                                        autoComplete="current-password"
                                    />
                                )}
                            </Field>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                    Cancelar
                                </Button>
                                <Button
                                    type="submit"
                                    variant="destructive"
                                    disabled={processing || typed.trim().toUpperCase() !== word}
                                >
                                    {confirm}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
