import { ThemeImage } from '#base/theme';

import { FurnitureTemplatePanel } from './FurnitureTemplatePanel';

/**
 * The card of a recycler prize box (`EcotronBoxFurniWidget`), with no frame, which drags by itself.
 * The open button shows only for the room's owner or a controller of any room. Once the open is
 * answered the same card shows the prize, with no date and no open button.
 */
export interface FurnitureEcotronBoxViewProps {
    /** The box's furni class, which picks the card: `matic_box` is the Furni-Matic one, anything else Ecotron's. */
    furniTypeName: string;
    /** The furni's `furniture_data`, which is the date written in the card's corner. */
    date: string;
    /** The room's owner, or a controller of any room. */
    canOpen: boolean;
    /** What came out, once the open is answered: its name and its icon's url. */
    prize?: { name: string; iconUrl: string };
    /** The open button's press, on the box's card. */
    onOpen?: () => void;
    onClose: () => void;
}

/** Where Flash creates the card's container, on both axes. */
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
