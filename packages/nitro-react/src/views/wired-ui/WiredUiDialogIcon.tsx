/**
 * The icon in the title bar of a wired's window: the `header_icon` of build 140's
 * `habbo_window_layout_frame_dialog`, drawn in the window's content.
 */
import { ThemeImage } from '#base/theme';

export interface WiredUiDialogIconProps {
    asset: string;
    /** Its place in the content. */
    left?: number;
    width?: number;
}

const SIZE = 30;
/** From the window's content, which is 3 in and 50 down. */
const LEFT = 23 - 3;
const TOP = 9 - 50;

export const WiredUiDialogIcon = ({ asset, left = LEFT, width = SIZE }: WiredUiDialogIconProps) => (
    <ThemeImage
        src={asset}
        eventMode="none"
        layout={{ position: 'absolute', left, top: TOP, width, height: SIZE }}
    />
);
