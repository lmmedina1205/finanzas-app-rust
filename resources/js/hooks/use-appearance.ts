import { useEffect, useState } from 'react';

type Appearance = 'light' | 'dark';

/** Follows the system until the person picks a side; the choice is kept in this browser. */
export function useAppearance() {
    const [appearance, setAppearance] = useState<Appearance>('light');

    useEffect(() => {
        setAppearance(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    }, []);

    function toggle() {
        const next: Appearance = appearance === 'dark' ? 'light' : 'dark';

        document.documentElement.classList.toggle('dark', next === 'dark');
        document
            .querySelector('meta[name="theme-color"]')
            ?.setAttribute('content', next === 'dark' ? '#0f1a19' : '#ffffff');
        localStorage.setItem('appearance', next);
        setAppearance(next);
    }

    return { appearance, toggle };
}
