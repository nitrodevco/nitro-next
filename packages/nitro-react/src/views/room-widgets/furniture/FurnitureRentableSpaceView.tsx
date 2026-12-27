import { useTranslation } from '#base/context/system';
import { TemplateWindow, useTemplateFrame } from '#base/theme';
import { GetFriendlyTime } from '#base/utils';

/**
 * A rentable space (`RentableSpaceDisplayWidget`, `rentablespace_xml`): the rent view while it is
 * free, the rented view while it is held.
 *
 * Not ported: `error_view` for a failed rent. A failure asks for the status again, so there is never
 * an error to show.
 */
export interface FurnitureRentableSpaceViewProps {
    rented: boolean;
    /** Whether the rented view offers `cancel_rent_button`: the space's owner, or staff. */
    canCancelRent: boolean;
    canRent: boolean;
    /** Zero while it can be rented; otherwise the server's reason. */
    canRentErrorCode: number;
    canAfford: boolean;
    renterName: string;
    /** Seconds left on the rent. */
    timeRemaining: number;
    price: number;
    onRent: () => void;
    onCancelRent: () => void;
    onClose: () => void;
}

/** The text for each of the server's reason codes. */
const RENT_ERROR_MESSAGES: Record<number, string> = {
    100: '${rentablespace.widget.error_reason_already_rented}',
    101: '${rentablespace.widget.error_reason_not_rented}',
    102: '${rentablespace.widget.error_reason_not_rented_by_you}',
    103: '${rentablespace.widget.error_reason_can_rent_only_one_space}',
    200: '${rentablespace.widget.error_reason_not_enough_credits}',
    201: '${rentablespace.widget.error_reason_not_enough_duckets}',
    202: '${rentablespace.widget.error_reason_no_permission}',
    203: '${rentablespace.widget.error_reason_no_habboclub}',
    300: '${rentablespace.widget.error_reason_disabled}',
    400: '${rentablespace.widget.error_reason_generic}',
};
/** The code whose text says you cannot afford the space. */
const NOT_ENOUGH_CREDITS = 200;

export const FurnitureRentableSpaceView = ({
    rented,
    canCancelRent,
    canRent,
    canRentErrorCode,
    canAfford,
    renterName,
    timeRemaining,
    price,
    onRent,
    onCancelRent,
    onClose,
}: FurnitureRentableSpaceViewProps) => {
    const t = useTranslation();
    const frame = useTemplateFrame({ id: 'furniture-rentable-space', centered: true, rememberPosition: false, onClose });
    const errorCode = !canRent ? canRentErrorCode : (!canAfford ? NOT_ENOUGH_CREDITS : undefined);

    return (
        <TemplateWindow
            id="habbo-room-ui-com/rentablespace_xml"
            frame={frame}
            bindings={{
                rent_view: { visible: !rented },
                price_label: { caption: `${price} x` },
                cant_rent_error: { visible: errorCode !== undefined, caption: (errorCode === undefined) ? undefined : (RENT_ERROR_MESSAGES[errorCode] ?? '') },
                rent_button: { disabled: errorCode !== undefined, onPointerTap: (errorCode === undefined) ? onRent : undefined },
                rented_view: { visible: rented },
                renter_name: { caption: renterName },
                time_remaining_label: { caption: GetFriendlyTime(t, timeRemaining) },
                cancel_rent_button: { visible: canCancelRent, onPointerTap: onCancelRent },
            }}
        />
    );
};
