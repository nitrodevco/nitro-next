/**
 * `height` pixels of nothing across the width (`SpacerPreset`). With `backgroundColor`, the gap
 * above a block is filled with that block's background.
 */
import { Region } from '#base/theme';

import { useWiredFillLayout } from './useWiredFillLayout';

export interface WiredSpacerProps {
    height: number;
    /** A CSS colour; absent for a transparent spacer. */
    backgroundColor?: string;
}

export const WiredSpacer = ({ height, backgroundColor }: WiredSpacerProps) => {
    const fillLayout = useWiredFillLayout();

    return (
        <Region
            backgroundColor={backgroundColor}
            layout={{ height, flexShrink: 0, ...fillLayout }}
        />
    );
};
