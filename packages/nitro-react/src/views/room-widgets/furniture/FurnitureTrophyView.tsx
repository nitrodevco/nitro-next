import { useTranslation } from '#base/context/system';
import { LayoutImage } from '#base/theme';

import { FurnitureTemplatePanel } from './FurnitureTemplatePanel';
import { getTrophyTheme } from './trophyTheme';

export interface FurnitureTrophyViewProps {
    /**
     * 0 gold, 1 silver, 2 bronze, anything else gold. A trophy's is its furni colour less one, as
     * furni colours count from 1.
     */
    color: number;
    /** The title bar's colour where the handler gave one (a badge display's rarity), else the theme's. */
    headerColor?: number;
    /** The plaque art's tint where the handler gave one, else white (none). */
    backgroundColor?: number;
    /** The plaque's own title (`frameTitle`); a trophy says "Trophy", a badge display says what it is. */
    title?: string;
    ownerName: string;
    date: string;
    message: string;
    onClose: () => void;
}

/**
 * A trophy's or badge display's engraving (`TrophyView`, `trophy` layout). It is read-only: a trophy
 * is engraved when it is bought. The close button is part of the art, and the layout only puts the
 * invisible `close` region over it.
 *
 * The texts are set once the window is built, so `name` keeps its right edge and `title` its centre
 * as they fit their texts.
 */
export const FurnitureTrophyView = ({ color, headerColor, backgroundColor, title, ownerName, date, message, onClose }: FurnitureTrophyViewProps) => {
    const theme = getTrophyTheme(color);
    const t = useTranslation();

    return (
        <FurnitureTemplatePanel
            id="habbo-room-ui-com/trophy"
            position="center"
            bindings={{
                close: { onPointerTap: onClose },
                title_bg: { color: headerColor || theme.header },
                title: { caption: title ?? t('widget.furni.trophy.title', 'Trophy'), setCaptionAfterBuild: true },
                greeting: { caption: message.replace(/\\r/g, '\n') },
                date: { caption: date },
                name: { caption: ownerName, setCaptionAfterBuild: true },
                trophy_bg: { asset: LayoutImage(theme.background), ...(backgroundColor ? { color: backgroundColor } : {}) },
            }}
        />
    );
};
