import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeftRight,
    CircleCheck,
    CreditCard,
    LayoutDashboard,
    LogOut,
    PiggyBank,
    Target,
    Wallet,
} from 'lucide-react';
import type { ReactNode } from 'react';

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
    SidebarTrigger,
} from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';

const links = [
    { href: '/', label: 'Resumen', icon: LayoutDashboard },
    { href: '/transactions', label: 'Movimientos', icon: ArrowLeftRight },
    { href: '/cards', label: 'Tarjetas', icon: CreditCard },
    { href: '/goals', label: 'Objetivos', icon: Target },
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
                    <SidebarHeader>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild tooltip="Finanzas">
                                    <Link href="/" className="text-primary font-semibold">
                                        <Wallet />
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
                    <SidebarFooter>
                        <p className="text-muted-foreground truncate px-2 text-xs group-data-[collapsible=icon]:hidden">
                            {props.auth.user?.name}
                        </p>
                        <SidebarMenu>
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
                    <header className="flex h-12 items-center gap-2 border-b bg-white px-3">
                        <SidebarTrigger aria-label="Mostrar u ocultar el menú" title="Mostrar u ocultar el menú" />
                        <span className="text-sm font-medium">{title}</span>
                    </header>
                    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6">
                        {typeof flash.toast === 'string' && (
                            <Alert role="status">
                                <CircleCheck />
                                <AlertTitle>{flash.toast}</AlertTitle>
                            </Alert>
                        )}
                        {children}
                    </div>
                </SidebarInset>
            </SidebarProvider>
        </TooltipProvider>
    );
}
