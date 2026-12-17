/**
 * `UnknownAbstractSectionPreset_9ff764.unk_79340e` (build 140) - a trax pack's furni icon centred in
 * its 40x40 box, the small furni placeholder until it is in, and for a pack without a furni.
 */
import { GetRoomEngine } from '@nitrodevco/nitro-renderer';

import { LayoutImage, ThemeImage } from '#base/theme';

const ICON_SIZE = 40;
const PLACEHOLDER = 'habbo-window-manager-com/placeholder_furni_small.png';

export interface WiredTraxPackIconProps {
    /** The type id of the pack's furni. */
    furniId: number | undefined;
}

export const WiredTraxPackIcon = ({ furniId }: WiredTraxPackIconProps) => (
    <ThemeImage
        src={((furniId === undefined) ? null : GetRoomEngine().getFurnitureFloorIconUrl(furniId)) ?? undefined}
        showLoadingPlaceholder={LayoutImage(PLACEHOLDER)}
        layout={{ width: ICON_SIZE, height: ICON_SIZE, flexShrink: 0 }}
    />
);
