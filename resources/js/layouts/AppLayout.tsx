import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeftRight,
    BookUser,
    ChartColumn,
    Tags,
    Calculator,
    CircleCheck,
    CreditCard,
    KeyRound,
    LayoutDashboard,
    LogOut,
    PiggyBank,
    Repeat,
    Target,
} from 'lucide-react';
import type { ReactNode } from 'react';

import MenuButton from '@/components/MenuButton';
import NewTransaction from '@/components/NewTransaction';
import { Alert, AlertTitle } from '@/components/ui/alert';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
} from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';

const links = [
    { href: '/', label: 'Resumen', icon: LayoutDashboard },
    { href: '/transactions', label: 'Movimientos', icon: ArrowLeftRight },
    { href: '/recurring', label: 'Fijos', icon: Repeat },
    { href: '/cards', label: 'Tarjetas', icon: CreditCard },
    { href: '/goals', label: 'Objetivos', icon: Target },
    { href: '/debts', label: 'Deudas', icon: BookUser },
    { href: '/simulator', label: 'Simulador', icon: Calculator },
    { href: '/reports', label: 'Informes', icon: ChartColumn },
    { href: '/categories', label: 'Categorías', icon: Tags },
    { href: '/budgets', label: 'Presupuestos', icon: PiggyBank },
];

export default function AppLayout({ title, children }: { title: string; children: ReactNode }) {
    const { url, props, flash } = usePage<{ auth: { user: { name: string } | null } }>();
    const path = url.split('?')[0];
    // The sidebar remembers whether it was hidden in this cookie...
    const open = typeof document === 'undefined' || !document.cookie.includes('sidebar_state=false');

    return (
        <TooltipProvider>
            <SidebarProvider defaultOpen={open}>
                <Head title={title} />
                <Sidebar collapsible="icon">
                    <SidebarHeader className="max-md:pt-[calc(env(safe-area-inset-top)+1.5rem)]">
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild size="lg" tooltip="Finanzas">
                                    <Link href="/" className="text-primary text-lg font-semibold">
                                        <img
                                            src="/icons/icon.svg?v=2"
                                            alt=""
                                            className="size-10 rounded-xl group-data-[collapsible=icon]:size-8"
                                        />
                                        <span>Finanzas</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarHeader>
                    <SidebarContent>
                        <SidebarGroup>
                            <nav aria-label="Menú principal">
                                <SidebarMenu>
                                    {links.map((link) => (
                                        <SidebarMenuItem key={link.href}>
                                            <SidebarMenuButton
                                                asChild
                                                isActive={path === link.href}
                                                tooltip={link.label}
                                                className="max-md:h-11 max-md:text-base"
                                            >
                                                <Link
                                                    href={link.href}
                                                    aria-current={path === link.href ? 'page' : undefined}
                                                >
                                                    <link.icon />
                                                    <span>{link.label}</span>
                                                </Link>
                                            </SidebarMenuButton>
                                        </SidebarMenuItem>
                                    ))}
                                </SidebarMenu>
                            </nav>
                        </SidebarGroup>
                    </SidebarContent>
                    <SidebarFooter className="max-md:pb-[calc(env(safe-area-inset-bottom)+1rem)]">
                        <p className="text-muted-foreground truncate px-2 text-xs group-data-[collapsible=icon]:hidden">
                            {props.auth.user?.name}
                        </p>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    asChild
                                    isActive={path === '/password'}
                                    tooltip="Contraseña"
                                    className="max-md:h-11 max-md:text-base"
                                >
                                    <Link href="/password">
                                        <KeyRound />
                                        <span>Contraseña</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild tooltip="Salir">
                                    <Link href="/logout" method="post" as="button">
                                        <LogOut />
                                        <span>Salir</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarFooter>
                </Sidebar>
                <SidebarInset className="min-w-0 bg-slate-50 text-slate-700">
                    {/* On phones the bar clears the status bar and stays in reach while scrolling... */}
                    <header className="sticky top-0 z-20 border-b bg-white pt-[env(safe-area-inset-top)] max-md:pt-[max(env(safe-area-inset-top),0.75rem)]">
                        <div className="flex h-14 items-center gap-2 px-3 md:h-12">
                            <MenuButton />
                            <span className="text-sm font-medium max-md:text-base">{title}</span>
                        </div>
                    </header>
                    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+6rem)]">
                        {typeof flash.toast === 'string' && (
                            <Alert role="status">
                                <CircleCheck />
                                <AlertTitle>{flash.toast}</AlertTitle>
                            </Alert>
                        )}
                        {children}
                    </div>
                    <NewTransaction />
                </SidebarInset>
            </SidebarProvider>
        </TooltipProvider>
    );
}
