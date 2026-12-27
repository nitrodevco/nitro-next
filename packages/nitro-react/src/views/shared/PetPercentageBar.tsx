/**
 * A 162x16 status bar (`createPercentageBar`): a one-pixel border round a dark well, filled to
 * `value / max` of the inner width, with a highlight over the top four pixels.
 */
import { Region } from '#base/theme';

import type { PetBarColors } from './petBarColors';

export const PET_BAR_WIDTH = 162;
export const PET_BAR_HEIGHT = 16;
const STATUS_BAR_HIGHLIGHT_HEIGHT = 4;
const STATUS_BAR_BORDER_COLOR = '#dadada';
const STATUS_BAR_BG_COLOR = '#3a3a3a';

export const PetPercentageBar = ({ value, max, colors }: { value: number; max: number; colors: PetBarColors }) => {
    const total = Math.max(max, 1);
    const ratio = Math.min(Math.max(value, 0), total) / total;
    const innerWidth = PET_BAR_WIDTH - 2;
    // The fill's width drops the fraction, as Flash's `fillRect` does.
    const filled = Math.trunc(ratio * innerWidth);

    return (
        <Region
            backgroundColor={STATUS_BAR_BORDER_COLOR}
            layout={{ position: 'absolute', left: 0, top: 0, width: PET_BAR_WIDTH, height: PET_BAR_HEIGHT }}
        >
            <Region
                backgroundColor={STATUS_BAR_BG_COLOR}
                layout={{ position: 'absolute', left: 1, top: 1, width: innerWidth, height: PET_BAR_HEIGHT - 2 }}
            />
            {(filled > 0) && (
                <>
                    <Region
                        backgroundColor={colors.content}
                        layout={{ position: 'absolute', left: 1, top: 1 + STATUS_BAR_HIGHLIGHT_HEIGHT, width: filled, height: PET_BAR_HEIGHT - 2 - STATUS_BAR_HIGHLIGHT_HEIGHT }}
                    />
                    <Region
                        backgroundColor={colors.highlight}
                        layout={{ position: 'absolute', left: 1, top: 1, width: filled, height: STATUS_BAR_HIGHLIGHT_HEIGHT }}
                    />
                </>
            )}
        </Region>
    );
};
