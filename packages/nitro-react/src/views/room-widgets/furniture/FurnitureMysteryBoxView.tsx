import { LayoutImage, ModalDialog, TemplateWindow, useTemplateFrame } from '#base/theme';

/**
 * A mystery box that has been started and is waiting on the other half (`mystery_box_open_dialog`).
 * Nothing here decides anything: the server says when to show it, when to take it away and what came
 * out.
 *
 * The header close only closes, where Flash's also sends the cancel. Both `*_base` bitmaps are
 * tinted with the session's box colour (the owner) or key colour (the other).
 */
export interface FurnitureMysteryBoxViewProps {
    /**
     * Whether you are the one who put the box down. The box holder and the key holder see the
     * same dialog with the halves swapped: each waits for what the other has.
     */
    isOwner: boolean;
    /** The tint of `reward_base` and `needed_base`, `0xRRGGBB`; none leaves them as they are. */
    color?: number;
    onCancel: () => void;
    onClose: () => void;
}

/** A `mysterybox_*` bitmap from the window manager's art. */
const mysteryBoxImage = (name: string) => LayoutImage(`habbo-window-manager-com/${name}.png`);

export const FurnitureMysteryBoxView = ({ isOwner, color, onCancel, onClose }: FurnitureMysteryBoxViewProps) => {
    const frame = useTemplateFrame({ id: 'mystery-box-open-dialog', modal: true, draggable: false, rememberPosition: false, onClose });
    const prefix = isOwner ? 'mysterybox.dialog.owner.' : 'mysterybox.dialog.other.';
    const mine = isOwner ? 'box' : 'key';
    const theirs = isOwner ? 'key' : 'box';

    return (
        <ModalDialog>
            <TemplateWindow
                id="habbo-room-ui-com/mystery_box_open_dialog"
                frame={frame}
                bindings={{
                    '': { caption: `\${${prefix}title}` },
                    subtitle_text: { caption: `\${${prefix}subtitle}` },
                    waiting_text: { caption: `\${${prefix}waiting}` },
                    cancel_button: { caption: `\${${prefix}cancel}`, onPointerTap: onCancel },
                    reward_base: { asset: mysteryBoxImage(`mysterybox_${mine}_base`), color },
                    reward_overlay: { asset: mysteryBoxImage(`mysterybox_${mine}_overlay`) },
                    needed_base: { asset: mysteryBoxImage(`mysterybox_${theirs}_base`), color },
                    needed_overlay: { asset: mysteryBoxImage(`mysterybox_${theirs}_overlay`) },
                }}
            />
        </ModalDialog>
    );
};
