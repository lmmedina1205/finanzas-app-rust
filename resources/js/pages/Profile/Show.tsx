import { Form, router, usePage } from '@inertiajs/react';

import DangerAction from '@/components/DangerAction';
import Field from '@/components/Field';
import Section from '@/components/Section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import UserAvatar from '@/components/UserAvatar';
import type { Profile } from '@/components/UserAvatar';

import AppLayout from '../../layouts/AppLayout';

const passwordFields = [
    { name: 'current_password', label: 'Contraseña actual', autoComplete: 'current-password' },
    { name: 'password', label: 'Contraseña nueva (mínimo 8 caracteres)', autoComplete: 'new-password' },
    { name: 'password_confirmation', label: 'Repite la contraseña nueva', autoComplete: 'new-password' },
];

export default function Show() {
    const { auth } = usePage<{ auth: { user: Profile } }>().props;
    const user = auth.user;

    return (
        <AppLayout title="Perfil">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Mi perfil</h1>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
                <Section title="Foto de perfil">
                    <Form
                        action="/avatar"
                        method="post"
                        resetOnSuccess
                        options={{ preserveScroll: true }}
                        className="space-y-4"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="flex items-center gap-4">
                                    <UserAvatar user={user} className="size-20 text-2xl" />
                                    <div className="space-y-1">
                                        <Field
                                            label="Elige una foto (JPG, PNG o WebP, hasta 2 MB)"
                                            error={errors.photo}
                                        >
                                            {(id) => (
                                                <Input
                                                    id={id}
                                                    type="file"
                                                    name="photo"
                                                    accept="image/jpeg,image/png,image/webp,image/gif"
                                                />
                                            )}
                                        </Field>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <Button type="submit" disabled={processing}>
                                        Subir foto
                                    </Button>
                                    {user.avatar && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => router.delete('/avatar', { preserveScroll: true })}
                                        >
                                            Quitar foto
                                        </Button>
                                    )}
                                </div>
                            </>
                        )}
                    </Form>
                </Section>

                <Section title="Mis datos">
                    <Form action="/profile" method="put" options={{ preserveScroll: true }} className="space-y-4">
                        {({ errors, processing }) => (
                            <>
                                <Field label="Nombre" error={errors.name}>
                                    {(id) => <Input id={id} name="name" defaultValue={user.name} autoComplete="name" />}
                                </Field>
                                <Field label="Correo" error={errors.email}>
                                    {(id) => (
                                        <Input
                                            id={id}
                                            type="email"
                                            name="email"
                                            defaultValue={user.email}
                                            autoComplete="email"
                                        />
                                    )}
                                </Field>
                                <Field label="Teléfono (opcional)" error={errors.phone}>
                                    {(id) => (
                                        <Input
                                            id={id}
                                            type="tel"
                                            name="phone"
                                            defaultValue={user.phone ?? ''}
                                            autoComplete="tel"
                                        />
                                    )}
                                </Field>
                                <Button type="submit" disabled={processing}>
                                    Guardar datos
                                </Button>
                            </>
                        )}
                    </Form>
                </Section>

                <Section title="Cambiar contraseña">
                    <Form
                        action="/password"
                        method="put"
                        resetOnSuccess
                        resetOnError
                        options={{ preserveScroll: true }}
                        className="space-y-4"
                    >
                        {({ errors, processing }) => (
                            <>
                                {passwordFields.map((field) => (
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
                                <p className="text-sm text-muted-foreground">
                                    Al cambiarla se cierra la sesión en tus otros dispositivos.
                                </p>
                            </>
                        )}
                    </Form>
                </Section>

                <Section title="Zona de peligro">
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <h3 className="text-sm font-semibold text-foreground">Restablecer mis datos</h3>
                            <p className="text-sm text-muted-foreground">
                                Borra tus movimientos, tarjetas, deudas, objetivos, fijos y presupuestos. Tu cuenta y
                                tus categorías se conservan.
                            </p>
                            <DangerAction
                                action="/data"
                                trigger="Restablecer mis datos"
                                title="¿Borrar todos tus datos?"
                                description="Esta acción no se puede deshacer."
                                confirm="Borrar mis datos"
                                word="BORRAR"
                            />
                        </div>
                        <div className="space-y-2 border-t pt-6">
                            <h3 className="text-sm font-semibold text-foreground">Eliminar mi cuenta</h3>
                            <p className="text-sm text-muted-foreground">
                                Borra tu cuenta, tu foto y todos tus datos. Después podrás registrar una cuenta nueva.
                            </p>
                            <DangerAction
                                action="/account"
                                trigger="Eliminar mi cuenta"
                                title="¿Eliminar tu cuenta?"
                                description="Se borrará todo y no se puede deshacer."
                                confirm="Eliminar cuenta"
                                word="ELIMINAR"
                            />
                        </div>
                    </div>
                </Section>
            </div>
        </AppLayout>
    );
}
