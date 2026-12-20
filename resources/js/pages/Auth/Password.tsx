import { Form } from '@inertiajs/react';

import Field from '@/components/Field';
import Section from '@/components/Section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import AppLayout from '../../layouts/AppLayout';

const fields = [
    { name: 'current_password', label: 'Contraseña actual', autoComplete: 'current-password' },
    { name: 'password', label: 'Contraseña nueva (mínimo 8 caracteres)', autoComplete: 'new-password' },
    { name: 'password_confirmation', label: 'Repite la contraseña nueva', autoComplete: 'new-password' },
];

export default function Password() {
    return (
        <AppLayout title="Contraseña">
            <h1 className="text-xl font-semibold text-slate-900">Cambiar contraseña</h1>

            <Section>
                <Form action="/password" method="put" resetOnSuccess resetOnError className="max-w-sm space-y-4">
                    {({ errors, processing }) => (
                        <>
                            {fields.map((field) => (
                                <Field key={field.name} label={field.label} error={errors[field.name]}>
                                    {(id) => (
                                        <Input
                                            id={id}
                                            type="password"
                                            name={field.name}
                                            autoComplete={field.autoComplete}
                                        />
                                    )}
                                </Field>
                            ))}
                            <Button type="submit" disabled={processing}>
                                Guardar contraseña
                            </Button>
                            <p className="text-xs text-slate-500">
                                Al cambiarla se cierra la sesión en tus otros dispositivos.
                            </p>
                        </>
                    )}
                </Form>
            </Section>
        </AppLayout>
    );
}
