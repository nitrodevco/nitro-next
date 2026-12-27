/**
 * The window manager's `progress_indicator` widget (`ProgressIndicatorWidget`): a row of `size`
 * disks (1 to 1000). In `position` mode the disk at `position` (counted from 1) is on; in `progress`
 * mode every disk before it is.
 */
import { Box, BoxLayout, LayoutImage, ThemeImage } from '@nitrodevco/nitro-theme';

import { clamp } from '#base/utils';

export type ProgressIndicatorStyle = 'flat' | 'etched';
export type ProgressIndicatorMode = 'position' | 'progress';

const MAXIMUM_SIZE = 1000;
const SPACING = 3;

export interface ProgressIndicatorWidgetProps {
    /** 1 by default. */
    size?: number;
    /** 0 by default. */
    position?: number;
    /** `flat` by default. */
    style?: ProgressIndicatorStyle;
    /** `position` by default. */
    mode?: ProgressIndicatorMode;
    layout?: BoxLayout;
}

export const ProgressIndicatorWidget = ({ size = 1, position = 0, style = 'flat', mode = 'position', layout }: ProgressIndicatorWidgetProps) => {
    const count = clamp(Math.trunc(size), 1, MAXIMUM_SIZE);

    return (
        <Box layout={{ flexDirection: 'row', alignItems: 'flex-start', gap: SPACING, ...layout }}>
            {Array.from({ length: count }, (_, index) => {
                const on = (mode === 'progress') ? (index < position) : ((index + 1) === position);

                return (
                    <ThemeImage
                        key={index}
                        src={LayoutImage(`habbo-window-manager-com/progress_disk_${style}_${on ? 'on' : 'off'}.png`)}
                    />
                );
            })}
        </Box>
    );
};
