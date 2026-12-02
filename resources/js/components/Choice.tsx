import type { ComponentProps, ReactNode } from 'react';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type Props = ComponentProps<typeof Select> & {
    id?: string;
    label?: string;
    placeholder?: string;
    className?: string;
    options: { value: string; label: string; icon?: ReactNode }[];
};

export default function Choice({ id, label, className = 'w-full', placeholder, options, ...props }: Props) {
    return (
        <Select {...props}>
            <SelectTrigger id={id} aria-label={label} className={className}>
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
                {options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                        {option.icon}
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
