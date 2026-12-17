import { ISimpleRoomObjectData } from '@nitrodevco/nitro-api';

import { useRoomUserByObjectId } from '#base/context/room';
import { TemplateBindings, TemplateWindow } from '#base/theme';

import { useButtonMenu, useMinimizedMenu } from './useButtonMenu';
import { useRentableBotButtons } from './useRentableBotButtons';

/**
 * The menu over a rentable bot - `RentableBotMenuView`, drawn from the
 * `habbo-room-ui-com/avatar_menu_widget` template it shares with `AvatarMenuView`. What it offers
 * is what the bot can do: each of its skills adds a button, some only for its owner, and a few
 * skills carry a label and a target in their command data that become buttons of their own - clones
 * of the layout's `link_template` and `nux_proceed_1`, which the layout keeps hidden.
 *
 * The list's items are the shown rows in the layout's child order (`useRentableBotButtons`), each a clone of
 * its layout row: hiding the rest and adding the clones, as `updateButtons` does, comes to that.
 * The captions are the layout's: `nux_take_tour` is `${avatar.widget.nux.take.tour}` and
 * `nux_proceed_1` `${avatar.widget.nux.proceed}`. Neither text file defines them today; they are
 * Flash's keys all the same, so they stay.
 */
export interface InfoBubbleRentableBotViewProps {
    objectData: ISimpleRoomObjectData;
    onClose: () => void;
}

export const InfoBubbleRentableBotView = ({ objectData, onClose }: InfoBubbleRentableBotViewProps) => {
    const userData = useRoomUserByObjectId(objectData.objectId);
    const buttons = useRentableBotButtons(objectData.objectId);
    const { button } = useButtonMenu();
    const { minimizedView, bindings: minimizeBindings } = useMinimizedMenu();

    if (!userData) return null;
    if (minimizedView) return minimizedView;

    const bindings: TemplateBindings = {
        ...minimizeBindings,
        name: { caption: userData.name, setCaptionAfterBuild: true },
        relationship_status: { visible: false },
        buttons: {
            items: buttons.map(({ key, row, caption, onPress }) => ({
                key,
                from: row,
                bindings: {
                    // `link_template` and `nux_proceed_1` are hidden in the layout; a clone is shown.
                    '': { visible: true },
                    button: button(`${key}/button`, () => {
                        onPress();
                        onClose();
                    }),
                    'button/label': { caption },
                },
            })),
        },
    };

    return (
        <TemplateWindow
            id="habbo-room-ui-com/avatar_menu_widget"
            bindings={bindings}
        />
    );
};
