import { useContext } from 'react';

import { Header } from '../../../Header';
import { TemplateBinding } from '../../templateBindings';
import { FILL } from '../templateRects';
import { ParentTintContext } from '../templateViewContext';

/**
 * A template's own `header` window - a captioned container's (`camera_interface_xml`'s `bgBorder`),
 * not a frame's, which `Frame` draws. Flash builds it from its style's header layout
 * (`habbo_window_layout_header_3`): the title, and in its `_CONTROLS` list the `header_button_help`
 * and `header_button_close` windows, both shown - no `FrameController` hides the help button by a
 * `helpPage` - and clicked as the window's code handles them by name (`CameraViewFinder`'s
 * `WME_CLICK` on `header_button_close` / `header_button_help`): their bindings (`headerClose` /
 * `headerHelp`). Drawn at the element's own rect: the variant's margins place a frame's header
 * inside its frame (`frame_3`'s titlebar at 6, 6), which this one is not. It takes its container's
 * colour - inferred: the camera's `bgBorder` is `0x555555`, exactly its art's header strip, over
 * which the official client shows no header skin of its own (r2-camera.png).
 */
export const TemplateHeader = ({ variant, caption, tintColor, binding }: { variant?: string; caption?: string; tintColor?: string; binding?: TemplateBinding }) => {
    const parentTint = useContext(ParentTintContext);
    const help = binding?.headerHelp;

    return (
        <Header
            variant={variant}
            caption={caption}
            tintColor={tintColor ?? parentTint}
            closeButtonVisible={binding?.headerClose?.visible ?? true}
            onClose={binding?.headerClose?.onPointerTap}
            helpButtonVisible={help?.visible ?? true}
            onHelp={help?.onPointerTap && (() => help.onPointerTap?.())}
            layout={{ ...FILL, margin: 0, marginLeft: 0, marginTop: 0, marginRight: 0, marginBottom: 0 }}
        />
    );
};
