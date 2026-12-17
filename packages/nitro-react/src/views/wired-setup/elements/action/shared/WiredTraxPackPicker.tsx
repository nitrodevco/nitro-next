/**
 * The trax pack window of `UnknownAbstractSectionPreset_9ff764.unk_dc49cf` (build 140): every pack,
 * three to a row, each a button with the furni's icon over its name. Picking one closes it.
 */
import { useSystemStore, useTranslation } from '#base/context/system';
import { WIRED_SAMPLE_SETS } from '#base/sound';
import { findTraxPackFurni, getTraxPackName } from '#base/wired';

import { WiredAlignCenter } from '../../../kit/WiredAlignCenter';
import { WiredContainerButton } from '../../../kit/WiredContainerButton';
import { WiredPaddedContainer } from '../../../kit/WiredPaddedContainer';
import { WiredPopupFrame } from '../../../kit/WiredPopupFrame';
import { WiredScrollList } from '../../../kit/WiredScrollList';
import { WiredSimpleList } from '../../../kit/WiredSimpleList';
import { useWiredStyle } from '../../../kit/WiredStyleContext';
import { WiredText } from '../../../kit/WiredText';
import { WiredTraxPackIcon } from './WiredTraxPackIcon';

const WINDOW_WIDTH = 360;
const LIST_HEIGHT = 366;
const ROW_PACKS = 3;
/** Between the tiles and the rows, and round the list and a tile's content. */
const SPACING = 6;
const TILE_MIN_HEIGHT = 75;
const TILE_SPACING = 3;

const ROWS = Array.from({ length: Math.ceil(WIRED_SAMPLE_SETS.length / ROW_PACKS) }, (_, row) => WIRED_SAMPLE_SETS.slice(row * ROW_PACKS, (row + 1) * ROW_PACKS));

interface PackTileProps {
    pack: number;
    onPress: () => void;
}

const PackTile = ({ pack, onPress }: PackTileProps) => {
    const { softTextColor } = useWiredStyle();
    const t = useTranslation();
    const furni = useSystemStore(x => findTraxPackFurni(x.floorItems, pack));
    const productData = useSystemStore(x => x.productData);
    const name = getTraxPackName(furni, productData, pack) ?? t('wiredfurni.params.trax_sound.pack_name', '', { id: String(pack) });

    return (
        <WiredContainerButton
            onPress={onPress}
            stretch={false}
            tooltip={name}
        >
            <WiredPaddedContainer
                left={SPACING}
                top={SPACING}
                right={SPACING}
                bottom={SPACING}
            >
                <WiredSimpleList
                    vertical={false}
                    centerVertically
                    minHeight={TILE_MIN_HEIGHT}
                >
                    <WiredSimpleList spacing={TILE_SPACING}>
                        <WiredAlignCenter>
                            <WiredTraxPackIcon furniId={furni?.id} />
                        </WiredAlignCenter>
                        <WiredText
                            text={name}
                            bold
                            maxLines={2}
                            align="center"
                            color={softTextColor}
                        />
                    </WiredSimpleList>
                </WiredSimpleList>
            </WiredPaddedContainer>
        </WiredContainerButton>
    );
};

export interface WiredTraxPackPickerProps {
    onPick: (pack: number) => void;
    onClose: () => void;
}

export const WiredTraxPackPicker = ({ onPick, onClose }: WiredTraxPackPickerProps) => (
    <WiredPopupFrame
        id="wired-trax-pack-picker"
        title="${wiredfurni.params.trax_sound.picker_title}"
        width={WINDOW_WIDTH}
        onClose={onClose}
    >
        <WiredPaddedContainer
            left={SPACING}
            top={SPACING}
            right={SPACING}
            bottom={SPACING}
        >
            <WiredScrollList
                minHeight={LIST_HEIGHT}
                maxHeight={LIST_HEIGHT}
                spacing={SPACING}
            >
                {ROWS.map(packs => (
                    <WiredPaddedContainer
                        key={packs[0]}
                        left={0}
                        top={0}
                        right={SPACING}
                        bottom={0}
                    >
                        <WiredSimpleList
                            vertical={false}
                            spacing={SPACING}
                        >
                            {packs.map(pack => (
                                <PackTile
                                    key={pack}
                                    pack={pack}
                                    onPress={() => onPick(pack)}
                                />
                            ))}
                        </WiredSimpleList>
                    </WiredPaddedContainer>
                ))}
            </WiredScrollList>
        </WiredPaddedContainer>
    </WiredPopupFrame>
);
