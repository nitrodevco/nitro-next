import { useTranslation } from '#base/context/system';
import { TemplateWindow } from '#base/theme';

/**
 * Where a room link teleport goes, asked before it takes you there (a `ConfirmDialog`). The message
 * marks the two names `%%room_name%%` and `%%room_owner%%`, with two per cent signs, so they are
 * filled in here rather than by the translator. It is set once the window is built, so that its
 * growth reaches the frame.
 */
export interface FurnitureRoomLinkViewProps {
    roomName: string;
    ownerName: string;
    onConfirm: () => void;
    onCancel: () => void;
}

export const FurnitureRoomLinkView = ({ roomName, ownerName, onConfirm, onCancel }: FurnitureRoomLinkViewProps) => {
    const t = useTranslation();

    const message = t('room.link.confirmation.message', '')
        .replace('%%room_name%%', roomName)
        .replace('%%room_owner%%', ownerName);

    return (
        <TemplateWindow
            id="habbo-window-manager-com/habbo_window_confirm_xml"
            frame={{ id: 'furniture-room-link', centered: true, rememberPosition: false, onClose: onCancel }}
            bindings={{
                '': { caption: t('room.link.confirmation.title') },
                '#DESCRIPTION': { caption: message, setCaptionAfterBuild: true },
                _alert_button_ok: { onPointerTap: onConfirm },
                _alert_button_cancel: { onPointerTap: onCancel },
            }}
        />
    );
};
