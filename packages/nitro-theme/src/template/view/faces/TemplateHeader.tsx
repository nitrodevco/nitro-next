import { useContext } from 'react';

import { Header } from '../../../Header';
import { TemplateBinding } from '../../templateBindings';
import { FILL } from '../templateRects';
import { ParentTintContext } from '../templateViewContext';

/**
 * A template's own `header` window: a captioned container's (`camera_interface_xml`'s `bgBorder`),
 * not a frame's, which `Frame` draws. Its help and close buttons are both shown, as no
 * `FrameController` hides help by a `helpPage`, and are clicked through the `headerClose` /
 * `headerHelp` bindings.
 *
 * Drawn at the element's own rect, without the margins that place a header inside a frame. It takes
 * its container's colour; this is inferred from the camera's `bgBorder` (`0x555555`, exactly its
 * art's header strip), over which the official client shows no header skin of its own.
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
