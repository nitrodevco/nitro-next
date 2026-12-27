import { useTranslation } from '#base/context/system';
import { TemplateBindings, TemplateWindow } from '#base/theme';

const TEMPLATE = 'habbo-room-ui-com/teleport_relink_xml';

/**
 * The furni infostand's teleport relink dialog: links to another of the user's teleports in the
 * room. The menu is disabled when there are none. While the answer is awaited, the menu and confirm
 * button are disabled and nothing closes the dialog.
 */
export interface InfostandTeleportRelinkViewProps {
    /** The menu's entries after "select": the user's other teleports of the room. */
    labels: readonly string[];
    /** The menu's selection: 0 its "select" entry. */
    selection: number;
    /** The choice was sent and not answered. */
    pending: boolean;
    onSelect: (selection: number) => void;
    onConfirm: () => void;
    onClose: () => void;
}

export const InfostandTeleportRelinkView = ({ labels, selection, pending, onSelect, onConfirm, onClose }: InfostandTeleportRelinkViewProps) => {
    const t = useTranslation();
    const canConfirm = !pending && (selection > 0);

    const close = () => {
        if (!pending) onClose();
    };

    const bindings: TemplateBindings = {
        teleport_relink: { caption: t('teleport.relink', 'Relink teleport') },
        teleport_relink_label: {
            caption: labels.length
                ? t('teleport.relink.select', 'Choose another teleport in this room.')
                : t('teleport.relink.none', 'No other eligible teleports in this room.'),
        },
        teleport_relink_target: {
            options: [ t('teleport.relink.select.target', 'Select teleport'), ...labels ],
            selection,
            disabled: pending || !labels.length,
            onSelect,
        },
        teleport_relink_confirm: { caption: t('teleport.relink', 'Relink'), disabled: !canConfirm, onPointerTap: () => canConfirm && onConfirm() },
        teleport_relink_cancel: { onPointerTap: close },
    };

    return (
        <TemplateWindow
            id={TEMPLATE}
            frame={{ id: 'teleport_relink', centered: true, rememberPosition: false, onClose: close }}
            bindings={bindings}
        />
    );
};
