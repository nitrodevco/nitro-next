/**
 * A 1px wide column of the style's `verticalSplitterColor`, `height` tall
 * (`VerticalSplitterPreset`). Static width: 1.
 */
import { Region } from '#base/theme';

import { useWiredStyle } from './WiredStyleContext';

export interface WiredVerticalSplitterProps {
    height: number;
}

export const WiredVerticalSplitter = ({ height }: WiredVerticalSplitterProps) => {
    const style = useWiredStyle();

    return (
        <Region
            backgroundColor={style.verticalSplitterColor}
            layout={{ width: 1, height, flexShrink: 0 }}
        />
    );
};
