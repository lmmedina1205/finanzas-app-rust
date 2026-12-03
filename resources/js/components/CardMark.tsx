import type { Bank } from '../billing';
import BankBadge from './BankBadge';
import FranchiseLogo from './FranchiseLogo';
import type { Franchise } from './FranchiseLogo';

/** The bank and franchise icons side by side, for rows and choices. */
export default function CardMark({ bank, franchise }: { bank: Bank | null; franchise: Franchise }) {
    return (
        <span className="inline-flex shrink-0 items-center gap-1">
            <BankBadge bank={bank} />
            <FranchiseLogo franchise={franchise} />
        </span>
    );
}
