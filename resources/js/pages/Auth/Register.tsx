import { Form, Link } from '@inertiajs/react';

import Field from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AuthLayout from '../../layouts/AuthLayout';

export default function Register() {
    return (
        <AuthLayout title="Crear cuenta">
            <Form action="/register" method="post" className="space-y-4">
                {({ errors, processing }) => (
                    <>
                        <Field label="Nombre" error={errors.name}>
                            {(id) => <Input id={id} name="name" autoComplete="name" />}
                        </Field>
                        <Field label="Correo" error={errors.email}>
                            {(id) => <Input id={id} type="email" name="email" autoComplete="email" />}
                        </Field>
                        <Field label="Contraseña" error={errors.password}>
                            {(id) => <Input id={id} type="password" name="password" autoComplete="new-password" />}
                        </Field>
                        <Field label="Confirmar contraseña">
                            {(id) => (
                                <Input
                                    id={id}
                                    type="password"
                                    name="password_confirmation"
                                    autoComplete="new-password"
                                />
                            )}
                        </Field>
                        <Button type="submit" className="w-full" disabled={processing}>
                            Registrarme
                        </Button>
                    </>
                )}
            </Form>
            <p className="mt-4 text-center text-sm">
                ¿Ya tienes cuenta?{' '}
                <Link href="/login" className="font-medium text-primary">
                    Inicia sesión
                </Link>
            </p>
        </AuthLayout>
    );
}
