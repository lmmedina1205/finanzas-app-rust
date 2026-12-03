import { useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { useSidebar } from '@/components/ui/sidebar';

/** How close to the left edge a swipe must start, and how far it must travel, in pixels. */
const EDGE = 32;
const DISTANCE = 60;

/** Opens or hides the menu, by tap or, on phones, by swiping from the left edge. */
export default function MenuButton() {
    const { isMobile, openMobile, setOpenMobile, toggleSidebar } = useSidebar();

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

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            aria-label="Mostrar u ocultar el menú"
            title="Mostrar u ocultar el menú"
            data-sidebar="trigger"
            className="bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary rounded-xl max-md:size-11"
        >
            {/* Three rounded bars of uneven length... */}
            <svg
                viewBox="0 0 24 24"
                aria-hidden
                className="size-5! max-md:size-6!"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
            >
                <path d="M4 6.5h16M4 12h11M4 17.5h7" />
            </svg>
        </Button>
    );
}
