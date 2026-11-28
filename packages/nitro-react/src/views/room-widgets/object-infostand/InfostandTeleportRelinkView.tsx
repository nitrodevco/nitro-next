import { useTranslation } from '#base/context/system';
import { TemplateBindings, TemplateWindow } from '#base/theme';

/** `UnknownClass_0f9d2a`'s layout, the room UI library's `teleport_relink_xml`. */
const TEMPLATE = 'habbo-room-ui-com/teleport_relink_xml';

/**
 * The furni infostand's teleport relink dialog - `UnknownClass_0f9d2a` of Habbo's build 116, drawn
 * from the layout it builds (`teleport_relink`, a 320x146 frame) and centres on the desktop.
 *
 * `open` is the bindings: the frame's title and the confirm button both take `teleport.relink`
 * (the layout captions neither), the label asks for a choice or says there is none to make, and
 * the menu lists its "select" entry and then the user's other teleports of the room - disabled
 * when there are none, as it is with the confirm button while the answer is awaited (`submit`).
 * `onWindowEvent`: the confirm button is enabled while the menu is on a teleport; a click on it
 * submits; the cancel button or the frame's close button closes. None of them does anything while
 * the answer is awaited.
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
