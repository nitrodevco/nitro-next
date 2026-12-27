/**
 * The wardrobe side panel (`WardrobeView`, `avatareditor_wardrobe_base`): the slots, seven to a
 * column.
 * - A usable slot holding a look shows it facing 4, cropped and centred, at half size with
 *   `zoom.enabled` (the small `h` render, else `sh` at full). `set_button` shows while the slot is
 *   usable and `get_button` while it also holds a look. An empty or locked slot draws nothing, as in
 *   Flash, which asks for the empty slot art under a name the library does not publish it by.
 * - Without club, every click opens the club centre and goes no further. With it, `set_button` saves
 *   the current look into the slot, and `get_button` and `get_figure` load the slot's look.
 * - Every slot is open at club level 1 and none below it.
 */
import { AvatarGenderType } from '@nitrodevco/nitro-api';

import { verifyClubLevel } from '#base/commands';
import { AvatarEditorWardrobeOutfit } from '#base/context/avatar-editor';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigBoolean } from '#base/context/system';
import { useOwnHasClub } from '#base/context/user';
import { TemplateItem, TemplateWindow, useAvatarImageTexture } from '#base/theme';

const SLOTS_PER_COL = 7;

/** `slot_template`'s `image` (22x48): the look is centred in it. */
const IMAGE_WIDTH = 22;
const IMAGE_HEIGHT = 48;

const SLOT_DIRECTION = 4;

export interface AvatarEditorWardrobeProps {
    slots: AvatarEditorWardrobeOutfit[];
    slotCount: number;
    onSave: (index: number) => void;
    onLoad: (index: number, outfit: NonNullable<AvatarEditorWardrobeOutfit>) => void;
}

/** A slot's look, cropped and centred in `image`. */
const WardrobeSlotImage = ({ figure, gender, zoom }: { figure: string; gender: AvatarGenderType; zoom: boolean }) => {
    const avatar = useAvatarImageTexture(figure, gender, { cropped: true, direction: SLOT_DIRECTION, scale: zoom ? 0.5 : 1 });

    if (!avatar.texture) return null;

    return (
        <pixiSprite
            texture={avatar.texture}
            eventMode="none"
            x={Math.trunc((IMAGE_WIDTH - avatar.width) / 2)}
            y={Math.trunc((IMAGE_HEIGHT - avatar.height) / 2)}
            layout={false}
        />
    );
};

export const AvatarEditorWardrobe = ({ slots, slotCount, onSave, onLoad }: AvatarEditorWardrobeProps) => {
    const zoom = useConfigBoolean('zoom.enabled');
    const { send } = useWebSocketContext();
    const count = Math.max(slotCount, slots.length);
    const usable = useOwnHasClub();

    const slotItem = (index: number): TemplateItem => {
        const outfit = slots[index] ?? null;
        const canGet = usable && !!outfit?.figure;
        const save = () => {
            if (verifyClubLevel(send)) onSave(index);
        };
        const load = () => {
            if (verifyClubLevel(send) && outfit?.figure) onLoad(index, outfit);
        };

        return {
            key: String(index),
            from: 'slot_template',
            bindings: {
                set_button: { visible: usable, onPointerTap: save },
                get_button: { visible: canGet, onPointerTap: load },
                get_figure: { onPointerTap: load },
                image: {
                    children: canGet && outfit && (
                        <WardrobeSlotImage
                            figure={outfit.figure}
                            gender={outfit.gender ?? AvatarGenderType.Male}
                            zoom={zoom}
                        />
                    ),
                },
            },
        };
    };

    const columns: TemplateItem[] = Array.from({ length: Math.ceil(count / SLOTS_PER_COL) }, (unused, column) => ({
        key: String(column),
        from: 'slots_column_template',
        bindings: {
            '': { items: Array.from({ length: Math.min(SLOTS_PER_COL, count - (column * SLOTS_PER_COL)) }, (unusedSlot, row) => slotItem((column * SLOTS_PER_COL) + row)) },
        },
    }));

    return (
        <TemplateWindow
            id="habbo-avatar-editor-com/avatareditor_wardrobe_base"
            bindings={{ slots_columns_list: { items: columns } }}
        />
    );
};
