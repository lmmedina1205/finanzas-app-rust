import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeftRight,
    BookUser,
    Calculator,
    ChartColumn,
    CircleCheck,
    CreditCard,
    LayoutDashboard,
    LogOut,
    Moon,
    PiggyBank,
    Repeat,
    Sun,
    Tags,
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
    SidebarGroupLabel,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
} from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import UserAvatar from '@/components/UserAvatar';
import type { Profile } from '@/components/UserAvatar';

import { useAppearance } from '../hooks/use-appearance';

const groups = [
    {
        label: 'Día a día',
        links: [
            { href: '/', label: 'Resumen', icon: LayoutDashboard },
            { href: '/transactions', label: 'Movimientos', icon: ArrowLeftRight },
            { href: '/recurring', label: 'Fijos', icon: Repeat },
        ],
    },
    {
        label: 'Mi dinero',
        links: [
            { href: '/cards', label: 'Tarjetas', icon: CreditCard },
            { href: '/budgets', label: 'Presupuestos', icon: PiggyBank },
            { href: '/goals', label: 'Objetivos', icon: Target },
            { href: '/debts', label: 'Deudas', icon: BookUser },
        ],
    },
    {
        label: 'Análisis',
        links: [
            { href: '/reports', label: 'Informes', icon: ChartColumn },
            { href: '/simulator', label: 'Simulador', icon: Calculator },
        ],
    },
    { label: 'Ajustes', links: [{ href: '/categories', label: 'Categorías', icon: Tags }] },
];

export default function AppLayout({ title, children }: { title: string; children: ReactNode }) {
    const { url, props, flash } = usePage<{ auth: { user: Profile | null } }>();
    const path = url.split('?')[0];
    const { appearance, toggle } = useAppearance();
    const dark = appearance === 'dark';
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
                                    <Link
                                        href="/"
                                        className="text-sidebar-foreground font-display text-xl font-bold tracking-tight"
                                    >
                                        <img
                                            src="/icons/icon.svg?v=3"
                                            alt=""
                                            className="size-9 rounded-lg shadow-sm group-data-[collapsible=icon]:size-8"
                                        />
                                        <span>Finanzas</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarHeader>
                    <SidebarContent>
                        <nav aria-label="Menú principal">
                            {groups.map((group) => (
                                <SidebarGroup key={group.label}>
                                    <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                                    <SidebarMenu>
                                        {group.links.map((link) => (
                                            <SidebarMenuItem key={link.href}>
                                                <SidebarMenuButton
                                                    asChild
                                                    isActive={path === link.href}
                                                    tooltip={link.label}
                                                    className="max-md:h-12 max-md:text-base"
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
                                </SidebarGroup>
                            ))}
                        </nav>
                    </SidebarContent>
                    <SidebarFooter className="max-md:pb-[calc(env(safe-area-inset-bottom)+1rem)]">
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    asChild
                                    size="lg"
                                    isActive={path === '/profile'}
                                    tooltip="Mi perfil"
                                    className="max-md:text-base"
                                >
                                    <Link href="/profile">
                                        {props.auth.user && <UserAvatar user={props.auth.user} className="size-8" />}
                                        <span className="grid min-w-0 text-left leading-tight">
                                            <span className="truncate font-medium">{props.auth.user?.name}</span>
                                            <span className="truncate text-sm font-normal text-muted-foreground">
                                                Mi perfil
                                            </span>
                                        </span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    tooltip={dark ? 'Modo claro' : 'Modo oscuro'}
                                    onClick={toggle}
                                    className="max-md:h-12 max-md:text-base"
                                >
                                    {dark ? <Sun /> : <Moon />}
                                    <span>{dark ? 'Modo claro' : 'Modo oscuro'}</span>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild tooltip="Salir" className="max-md:h-12 max-md:text-base">
                                    <Link href="/logout" method="post" as="button">
                                        <LogOut />
                                        <span>Salir</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarFooter>
                </Sidebar>
                <SidebarInset className="min-w-0 bg-background text-foreground">
                    {/* On phones the bar clears the status bar and stays in reach while scrolling... */}
                    <header className="sticky top-0 z-20 border-b bg-card pt-[env(safe-area-inset-top)] max-md:pt-[max(env(safe-area-inset-top),0.75rem)]">
                        <div className="flex h-14 items-center gap-2 px-3 md:h-12">
                            <MenuButton />
                            <span className="text-sm font-medium max-md:text-base">{title}</span>
                        </div>
                    </header>
                    <div className="w-full space-y-6 px-4 pt-6 md:px-6 lg:px-8 pb-[calc(env(safe-area-inset-bottom)+6rem)]">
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
