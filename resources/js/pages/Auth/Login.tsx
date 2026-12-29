import { Link, useForm } from '@inertiajs/react';

import Field from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '../../layouts/AuthLayout';

export default function Login({ canRegister }: { canRegister: boolean }) {
    const form = useForm({ email: '', password: '', remember: true });

    return (
        <AuthLayout title="Iniciar sesión">
            <form
                className="space-y-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post('/login');
                }}
            >
                <Field label="Correo" error={form.errors.email}>
                    {(id) => (
                        <Input
                            id={id}
                            type="email"
                            name="email"
                            autoComplete="email"
                            value={form.data.email}
                            onChange={(event) => form.setData('email', event.target.value)}
                        />
                    )}
                </Field>
                <Field label="Contraseña" error={form.errors.password}>
                    {(id) => (
                        <Input
                            id={id}
                            type="password"
                            name="password"
                            autoComplete="current-password"
                            value={form.data.password}
                            onChange={(event) => form.setData('password', event.target.value)}
                        />
                    )}
                </Field>
                <div className="flex items-center gap-2">
                    <Checkbox
                        id="remember"
                        checked={form.data.remember}
                        onCheckedChange={(checked) => form.setData('remember', checked === true)}
                    />
                    <Label htmlFor="remember">Recordarme</Label>
                </div>
                <Button type="submit" className="w-full" disabled={form.processing}>
                    Entrar
                </Button>
            </form>
            <details className="mt-4 text-center text-sm">
                <summary className="text-primary cursor-pointer font-medium">¿Olvidaste tu contraseña?</summary>
                <p className="mt-2 text-muted-foreground">Restablécela en el Mac, desde la carpeta de la app, con:</p>
                <code className="bg-muted mt-2 block rounded-md px-3 py-2">scripts/cambiar-clave.sh</code>
            </details>
            {canRegister && (
                <p className="mt-4 text-center text-sm">
                    ¿No tienes cuenta?{' '}
                    <Link href="/register" className="font-medium text-primary">
                        Regístrate
                    </Link>
                </p>
            )}
        </AuthLayout>
    );
}
