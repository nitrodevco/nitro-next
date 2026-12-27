/**
 * The icon in the title bar of a wired's window (`header_icon`). It goes in the frame's
 * `headerChildren`, as the content area's crop would cut it from the title bar.
 */
import { ThemeImage } from '#base/theme';

export interface WiredUiDialogIconProps {
    asset: string;
    left?: number;
    width?: number;
}

const SIZE = 30;
const LEFT = 23;
const TOP = 9;

export const WiredUiDialogIcon = ({ asset, left = LEFT, width = SIZE }: WiredUiDialogIconProps) => (
    <ThemeImage
        src={asset}
        eventMode="none"
        layout={{ position: 'absolute', left, top: TOP, width, height: SIZE }}
    />
);
