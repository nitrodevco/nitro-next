import { ThemeImage } from '#base/theme';

import { FurnitureTemplatePanel } from './FurnitureTemplatePanel';

/**
 * The card of a recycler prize box - `EcotronBoxFurniWidget.showInterface`, which builds
 * `habbo-room-ui-com/ecotronbox_card` or `habbo-room-ui-com/ecotronbox_card_furnimatic` by the
 * furni's class name (`_interfaceMapByFurniTypeName`) into a container at (100, 100): a card with
 * no frame that drags by itself (`draggable_with_mouse`), the box's date in `ecotronbox_card_date`,
 * and the open (`ecotronbox_card_btn_open`) and close (`ecotronbox_card_btn_close`) buttons. The open
 * button shows only for the room's owner or a controller of any room (`setOpenButton`).
 *
 * The same card shows the prize once the open is answered (`RWEBDUE_CONTENTS`): built again, with
 * the date it was cleared of (`hideInterface`), the prize's icon centred in `ecotronbox_card_preview`
 * at its own size (`showIcon`), its name in `ecotronbox_card_msg` (`showDescription`) and no open
 * button.
 */
export interface FurnitureEcotronBoxViewProps {
    /** The box's furni class, which picks the card: `matic_box` is the Furni-Matic one, anything else Ecotron's. */
    furniTypeName: string;
    /** The furni's `furniture_data`, which is the date written in the card's corner. */
    date: string;
    /** `controller`: the room's owner or a controller of any room. */
    canOpen: boolean;
    /** What came out, once the open is answered: its name and its icon's url. */
    prize?: { name: string; iconUrl: string };
    /** The open button's press, on the box's card. */
    onOpen?: () => void;
    onClose: () => void;
}

/** `showInterface`: the card's container is made at (100, 100) of the desktop. */
const CARD_POSITION = 100;

export const FurnitureEcotronBoxView = ({ furniTypeName, date, canOpen, prize, onOpen, onClose }: FurnitureEcotronBoxViewProps) => {
    const isFurnimatic = (furniTypeName === 'matic_box');

    return (
        <FurnitureTemplatePanel
            id={isFurnimatic ? 'habbo-room-ui-com/ecotronbox_card_furnimatic' : 'habbo-room-ui-com/ecotronbox_card'}
            position={{ x: CARD_POSITION, y: CARD_POSITION }}
            bindings={{
                ecotronbox_card_date: { caption: date },
                ecotronbox_card_btn_open: (canOpen && onOpen) ? { onPointerTap: onOpen } : { visible: false },
                ecotronbox_card_btn_close: { onPointerTap: onClose },
                ...(prize && {
                    ecotronbox_card_preview: {
                        children: (
                            <ThemeImage
                                src={prize.iconUrl}
                                bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                                layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
                            />
                        ),
                    },
                    ecotronbox_card_msg: { caption: prize.name },
                }),
            }}
        />
    );
};
