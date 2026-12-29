export interface Profile {
    name: string;
    email: string;
    phone: string | null;
    avatar: string | null;
}

function initials(name: string): string {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join('');
}

/** The person's photo, or their initials when they have none. */
export default function UserAvatar({ user, className = 'size-9' }: { user: Profile; className?: string }) {
    if (user.avatar) {
        return (
            <img
                src={`/avatar?v=${encodeURIComponent(user.avatar)}`}
                alt=""
                className={`${className} shrink-0 rounded-full object-cover`}
            />
        );
    }

    return (
        <span
            aria-hidden
            className={`${className} bg-primary/15 text-primary flex shrink-0 items-center justify-center rounded-full text-sm font-semibold`}
        >
            {initials(user.name)}
        </span>
    );
}
