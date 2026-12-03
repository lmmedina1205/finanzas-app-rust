import type { ChangeEvent, ComponentProps } from 'react';

import { Input } from '@/components/ui/input';

import { cursorAfter, groupAmount } from '../lib/amount';

/** An amount field that adds the thousands dots as it is typed. Works controlled or not. */
export default function MoneyInput({ onChange, ...props }: ComponentProps<typeof Input>) {
    function format(event: ChangeEvent<HTMLInputElement>) {
        const field = event.target;
        const { data, inputType } = event.nativeEvent as InputEvent;
        let text = field.value;
        let cursor = field.selectionStart ?? text.length;

        // Some phone keypads only offer a dot for decimals, and pasted figures may use one too...
        if (data === '.') text = `${text.slice(0, cursor - 1)},${text.slice(cursor)}`;
        if (inputType === 'insertFromPaste' && /^\d+\.\d{1,2}$/.test(text)) text = text.replace('.', ',');

        const typed = text.slice(0, cursor).replace(/[^\d,]/g, '').length;
        const formatted = groupAmount(text);
        cursor = cursorAfter(formatted, typed);

        field.value = formatted;
        field.setSelectionRange(cursor, cursor);
        onChange?.(event);
    }

    return <Input {...props} inputMode="decimal" onChange={format} />;
}
