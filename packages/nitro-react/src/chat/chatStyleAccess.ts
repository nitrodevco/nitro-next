import type { IChatStyle } from './ChatStyle';

/** The flags of the hotel's chat bubble editor that say who may speak with a style. */
export type ChatStyleAccess = Pick<IChatStyle, 'isSystemStyle' | 'isPurchasable' | 'isStaffOverrideable' | 'isStaffOnly' | 'isAmbassadorOnly' | 'isHcOnly'>;

export interface ChatStyleUser {
    hasClub: boolean;
    isAmbassador: boolean;
    isStaff: boolean;
    ownsStyle: boolean;
}

/**
 * Whether a user may speak with a style: Turbo's `ChatStyles.CanSpeakWith`, which says a line in any
 * other style in the normal bubble. Every flag has to be met; one staff may pick anyway asks them for
 * neither club nor ambassador, but still has to be owned.
 */
export const canUseChatStyle = (style: ChatStyleAccess, user: ChatStyleUser): boolean => {
    if (style.isSystemStyle) return false;

    if (style.isPurchasable && !user.ownsStyle) return false;

    if (style.isStaffOverrideable && user.isStaff) return true;

    if (style.isStaffOnly && !user.isStaff) return false;

    if (style.isAmbassadorOnly && !user.isAmbassador && !user.isStaff) return false;

    return !style.isHcOnly || user.hasClub;
};
