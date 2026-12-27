/**
 * The club centre's pure helpers: which club badge the user shows, and their club status.
 * `drift/constants.py` holds `CLUB_BADGES` to Flash's.
 */
import type { ClubSubscription } from '#base/context/user';

export const DEFAULT_CLUB_BADGE = 'HC1';

/** Lowest first: the last one the user owns is shown. */
export const CLUB_BADGES: readonly string[] = [ 'ACH_VipHC1', 'ACH_VipHC2', 'ACH_VipHC3', 'ACH_VipHC4', 'ACH_VipHC5', 'HC1', 'HC2', 'HC3', 'HC4', 'HC5' ];

/** `undefined` for none. */
export const resolveClubBadgeId = (badgeCodes: readonly string[]): string | undefined => {
    let badgeId: string | undefined = undefined;

    for (const code of CLUB_BADGES) {
        if (badgeCodes.includes(code)) badgeId = code;
    }

    return badgeId;
};

export const CLUB_STATUS_ACTIVE = 'active';
export const CLUB_STATUS_NONE = 'none';
export const CLUB_STATUS_EXPIRED = 'expired';

/** Club days left, club once had, or never. */
export const resolveClubStatus = (subscription: ClubSubscription): string => {
    if (subscription.clubDays > 0) return CLUB_STATUS_ACTIVE;

    if ((subscription.pastClubDays > 0) || (subscription.pastVipDays > 0)) return CLUB_STATUS_EXPIRED;

    return CLUB_STATUS_NONE;
};
