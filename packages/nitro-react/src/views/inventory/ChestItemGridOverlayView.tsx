import { LayoutImage, TemplateWindow } from '#base/theme';
import { LimitedItemNumber } from '#base/views/shared/LimitedItemNumber';

export type ChestOverlayColor = 'silver' | 'gold' | 'brown';

/** The width of the slot the number is centred in (`chest_plaque_number_bitmap`). */
const NUMBER_WIDTH = 24;

export interface ChestItemGridOverlayViewProps {
    /** What the chest holds, shown in the plaque's number glyphs. */
    contentsCount: number;
    color: ChestOverlayColor;
}

/**
 * The plaque over a chest's grid item (`ChestItemGridOverlayWidget`): a plaque of `color`, with
 * `contentsCount` in the limited items' number glyphs.
 */
export const ChestItemGridOverlayView = ({ contentsCount, color }: ChestItemGridOverlayViewProps) => (
    <TemplateWindow
        id="habbo-window-manager-com/chest_overlay_griditem_xml"
        bindings={{
            chest_plaque_bitmap: { asset: LayoutImage(`habbo-window-manager-com/chest_overlay_${color}_plaque.png`) },
            chest_plaque_number_bitmap: {
                children: (
                    <LimitedItemNumber
                        value={contentsCount}
                        width={NUMBER_WIDTH}
                        layout={{ left: 0, top: 0 }}
                    />
                ),
            },
        }}
    />
);
