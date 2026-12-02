export const franchises = {
    visa: 'Visa',
    mastercard: 'Mastercard',
    american_express: 'American Express',
    diners_club: 'Diners Club',
};

export type Franchise = keyof typeof franchises;

const marks: Record<Franchise, React.ReactNode> = {
    visa: (
        <>
            <rect width="48" height="30" rx="4" fill="#fff" />
            <text x="24" y="20.5" textAnchor="middle" fontSize="15" fontWeight="800" fontStyle="italic" fill="#1434cb">
                VISA
            </text>
        </>
    ),
    mastercard: (
        <>
            <rect width="48" height="30" rx="4" fill="#fff" />
            <circle cx="19" cy="15" r="9" fill="#eb001b" />
            <circle cx="29" cy="15" r="9" fill="#f79e1b" />
            <path d="M24 7.5a9 9 0 0 1 0 15 9 9 0 0 1 0-15Z" fill="#ff5f00" />
        </>
    ),
    american_express: (
        <>
            <rect width="48" height="30" rx="4" fill="#006fcf" />
            <text x="24" y="19.5" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff">
                AMEX
            </text>
        </>
    ),
    diners_club: (
        <>
            <rect width="48" height="30" rx="4" fill="#fff" />
            <circle cx="24" cy="15" r="11" fill="#0079be" />
            <path d="M21.5 8a7.5 7.5 0 0 0 0 14ZM26.500 8a7.500 7.500 0 0 1 0 14Z" fill="#fff" />
        </>
    ),
};

export default function FranchiseLogo({ franchise }: { franchise: Franchise }) {
    return (
        <svg
            viewBox="0 0 48 30"
            role="img"
            aria-label={franchises[franchise]}
            className="ring-border h-7.5 w-12 shrink-0 rounded ring-1"
            fontFamily="Arial, sans-serif"
        >
            {marks[franchise]}
        </svg>
    );
}
