/**
 * The badge details window shown while the pointer is over a badge, by the infostand
 * (`badge_details`) and the extended profile (`extended_profile_badge_details`). It opens beside the
 * badge, centred on its height.
 */
import { Container as PixiContainer } from 'pixi.js';
import { useState } from 'react';

import { Box, FloatingPopup, GlobalRect, TemplateBindings, TemplateWindow, TemplateWindows, useLayoutSize } from '#base/theme';

import { BadgeDetails } from './useBadgeDetails';

/** Both details layouts' width, which a window left of its badge is placed by. */
const DETAILS_WIDTH = 263;

/** The window ends this far under `details_list`. */
const DETAILS_BOTTOM_SPACING = 6;

const RARITY_TEXT_COLOR = 0xffffff;

export interface BadgeDetailsPopupProps {
    /** The details layout: `badge_details` or `extended_profile_badge_details`. */
    templateId: string;
    /** The badge's global rect. */
    anchor: GlobalRect;
    /** Which side of the badge the window opens on. */
    side: 'left' | 'right';
    details: BadgeDetails;
}

export const BadgeDetailsPopup = ({ templateId, anchor, side, details }: BadgeDetailsPopupProps) => {
    const [ node, setNode ] = useState<PixiContainer | null>(null);
    const size = useLayoutSize(node);

    const bindings: TemplateBindings = {
        name: { caption: details.name },
        description: { visible: !!details.description.length, caption: details.description },
        rarity_tag: details.rarity ? { visible: true, color: details.rarity.color } : { visible: false },
        // Set on the built window, so that `rarity_border` widens the tag to the text, past the
        // layout's 92.
        rarity_border: { caption: details.rarity?.text ?? '', setCaptionAfterBuild: true },
        rarity: { caption: details.rarity?.text ?? '', color: RARITY_TEXT_COLOR, setCaptionAfterBuild: true },
        owner_count: { visible: details.ownerCount !== undefined, caption: details.ownerCount ?? '' },
    };

    const arrange = ({ find, root }: TemplateWindows) => {
        const list = find('details_list');

        if (list) root()?.setHeight(list.y + list.height + DETAILS_BOTTOM_SPACING);
    };

    return (
        <FloatingPopup
            x={Math.trunc((side === 'left') ? (anchor.x - DETAILS_WIDTH) : (anchor.x + anchor.width))}
            y={Math.trunc(anchor.y + ((anchor.height - size.height) / 2))}
            onOutsideClick={() => undefined}
        >
            <Box
                ref={setNode}
                eventMode="none"
                layout={{ flexDirection: 'column' }}
            >
                <TemplateWindow
                    id={templateId}
                    bindings={bindings}
                    arrange={arrange}
                />
            </Box>
        </FloatingPopup>
    );
};
