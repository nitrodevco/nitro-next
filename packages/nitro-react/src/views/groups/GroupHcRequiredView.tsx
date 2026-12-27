/**
 * The club-required window (`club_required`), opened when the server turns down a join or an edit
 * for want of a club membership.
 */
import { TemplateWindow, useTemplateFrame } from '#base/theme';

export interface GroupHcRequiredViewProps {
    /** Which wording `info_txt` shows: joining a club-only group, or managing one. */
    reason: 'join' | 'manage';
    onClose: () => void;
    onBuyClub: () => void;
}

export const GroupHcRequiredView = ({ reason, onClose, onBuyClub }: GroupHcRequiredViewProps) => {
    const frame = useTemplateFrame({ id: 'hc_required_window', centered: true, rememberPosition: false, onClose });

    return (
        <TemplateWindow
            id="habbo-groups-com/club_required"
            frame={frame}
            bindings={{
                info_txt: { caption: `\${group.hcrequired.info.${reason}}` },
                cancel_link_region: { onPointerTap: onClose },
                join_button: { onPointerTap: onBuyClub },
                more_info_link_region: { onPointerTap: onBuyClub },
            }}
        />
    );
};
