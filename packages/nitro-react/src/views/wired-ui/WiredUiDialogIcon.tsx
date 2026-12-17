/**
 * The icon in the title bar of a wired's window: the `header_icon` of build 140's
 * `habbo_window_layout_frame_dialog`, which the window's code sets. It goes in the frame's header
 * (`headerChildren`): the content area's crop would cut it from the title bar.
 */
import { ThemeImage } from '#base/theme';

export interface WiredUiDialogIconProps {
    asset: string;
    /** Its place in the frame. */
    left?: number;
    width?: number;
}

const SIZE = 30;
/** `header_icon`'s place in the frame. */
const LEFT = 23;
const TOP = 9;

export const WiredUiDialogIcon = ({ asset, left = LEFT, width = SIZE }: WiredUiDialogIconProps) => (
    <ThemeImage
        src={asset}
        eventMode="none"
        layout={{ position: 'absolute', left, top: TOP, width, height: SIZE }}
    />
);
