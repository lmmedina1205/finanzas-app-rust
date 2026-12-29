import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { useSidebar } from '@/components/ui/sidebar';

/** How close to the left edge a swipe must start, and how far it must travel, in pixels. */
const EDGE = 32;
const DISTANCE = 60;

/** Opens or hides the menu, by tap or, on phones, by swiping from the left edge. */
export default function MenuButton() {
    const { isMobile, openMobile, setOpenMobile, state, toggleSidebar } = useSidebar();

    useEffect(() => {
        if (!isMobile) return;

        let start: { x: number; y: number } | null = null;

        function begin(event: TouchEvent) {
            const touch = event.touches[0];
            start = openMobile || touch.clientX <= EDGE ? { x: touch.clientX, y: touch.clientY } : null;
        }

        function move(event: TouchEvent) {
            if (!start) return;

            const dx = event.touches[0].clientX - start.x;
            const dy = event.touches[0].clientY - start.y;
            // A mostly vertical drag is the page scrolling...
            if (Math.abs(dx) < DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.5) return;

            if (dx > 0 !== openMobile) setOpenMobile(dx > 0);
            start = null;
        }

        const options = { passive: true };
        window.addEventListener('touchstart', begin, options);
        window.addEventListener('touchmove', move, options);

        return () => {
            window.removeEventListener('touchstart', begin);
            window.removeEventListener('touchmove', move);
        };
    }, [isMobile, openMobile, setOpenMobile]);

    const open = isMobile ? openMobile : state === 'expanded';
    const label = open ? 'Ocultar el menú' : 'Mostrar el menú';
    const Icon = isMobile ? (open ? X : Menu) : open ? PanelLeftClose : PanelLeftOpen;

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            aria-label={label}
            aria-expanded={open}
            title={label}
            data-sidebar="trigger"
            className="text-muted-foreground hover:bg-accent hover:text-foreground rounded-lg max-md:size-11"
        >
            <Icon className="size-5! max-md:size-6!" aria-hidden />
        </Button>
    );
}
