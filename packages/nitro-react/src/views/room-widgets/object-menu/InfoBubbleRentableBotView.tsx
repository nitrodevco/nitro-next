import { ISimpleRoomObjectData } from '@nitrodevco/nitro-api';

import { useRoomUserByObjectId } from '#base/context/room';
import { TemplateBindings, TemplateWindow } from '#base/theme';

import { useButtonMenu, useMinimizedMenu } from './useButtonMenu';
import { useRentableBotButtons } from './useRentableBotButtons';

/**
 * The menu over a rentable bot (`RentableBotMenuView`, layout `avatar_menu_widget`, shared with the
 * user menu). Each of the bot's skills adds a button, some only for its owner. A few carry a label
 * and a target in their command data that become buttons of their own, cloned from the layout's
 * hidden `link_template` and `nux_proceed_1`.
 *
 * Neither text file defines `${avatar.widget.nux.take.tour}` or `${avatar.widget.nux.proceed}`
 * today. They are Flash's keys all the same, so they stay.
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
