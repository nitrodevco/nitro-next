import { GetTicker } from '@nitrodevco/nitro-renderer';
import { useEffect, useState } from 'react';

import { LayoutImage, TemplateWindow, ThemeImage } from '#base/theme';

import { LimitedItemNumber } from './LimitedItemNumber';

const SHINE_INTERVAL_MS = 10000;
const SHINE_LENGTH_MS = 250;
/** `unique_item_label_plaque_metal`'s height. */
const PLAQUE_METAL_HEIGHT = 36;
/** `unique_item_overlay_plaque_background_bitmap`'s size in `unique_item_overlay_griditem_xml`. */
const PLAQUE_WIDTH = 34;
const PLAQUE_HEIGHT = 7;
/** `unique_item_overlay_plaque_number_bitmap`'s width, the slot the number is centred in. */
const NUMBER_WIDTH = 24;
const PLAQUE_METAL = LayoutImage('habbo-window-manager-com/unique_item_label_plaque_metal.png');

/**
 * The shine on the metal plaque: every 10 seconds the slice of the sheet it shows slides down for a
 * quarter second, then snaps back to the top. A still overlay keeps the top of the sheet.
 */
const usePlaqueShineOffset = (animated: boolean) => {
    const [ offset, setOffset ] = useState(0);

    useEffect(() => {
        if (!animated) return;

        let time = 0;
        let lastShine = 0;

        const update = () => {
            time += GetTicker().deltaMS;

            if ((time - lastShine) <= SHINE_INTERVAL_MS) return;

            const progress = (time - lastShine - SHINE_INTERVAL_MS) / SHINE_LENGTH_MS;

            if (progress < 1) {
                setOffset(Math.trunc((PLAQUE_METAL_HEIGHT - PLAQUE_HEIGHT) * progress));

                return;
            }

            setOffset(0);
            lastShine = time;
        };

        GetTicker().add(update);

        return () => {
            GetTicker().remove(update);
            setOffset(0);
        };
    }, [ animated ]);

    return offset;
};

export interface LimitedItemGridOverlayViewProps {
    /** The catalogue gives the series size here. */
    serialNumber: number;
    /** `animated`: every caller sets it but the wired furni chest. */
    animated?: boolean;
}

/** The limited edition plaque over a grid item's icon (`limited_item_overlay_grid`). */
export const LimitedItemGridOverlayView = ({ serialNumber, animated = true }: LimitedItemGridOverlayViewProps) => {
    const offset = usePlaqueShineOffset(animated);

    return (
        <TemplateWindow
            id="habbo-window-manager-com/unique_item_overlay_griditem_xml"
            bindings={{
                unique_item_overlay_plaque_background_bitmap: {
                    children: (
                        <ThemeImage
                            src={PLAQUE_METAL}
                            frame={{ x: 0, y: offset, width: PLAQUE_WIDTH, height: PLAQUE_HEIGHT }}
                            layout={{ position: 'absolute', left: 0, top: 0 }}
                        />
                    ),
                },
                unique_item_overlay_plaque_number_bitmap: {
                    children: (
                        <LimitedItemNumber
                            value={serialNumber}
                            width={NUMBER_WIDTH}
                            layout={{ left: 0, top: 0 }}
                        />
                    ),
                },
            }}
        />
    );
};
