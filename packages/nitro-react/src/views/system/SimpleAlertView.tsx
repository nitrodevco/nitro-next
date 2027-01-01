import { useMemo } from 'react';

import { useViewportSize } from '#base/hooks';
import { ModalDialog, TemplateWindow, useTemplateFrame } from '#base/theme';

import { arrangeSimpleAlert } from './arrangeSimpleAlert';

/**
 * `simpleAlert` (`SimpleAlertDialog`, layout `simple_alert_xml`): a modal dialog that only
 * `close_button` closes. `message` scrolls in `message_list`, which is as tall as the message while
 * the alert still fits the desktop. A layout without that list grows with its message.
 */
const TEMPLATE = 'habbo-window-manager-com/simple_alert_xml';

export interface SimpleAlertViewProps {
    /** The dialog's id in the system store, which names its frame. */
    id: number;
    /** `caption` of the frame, as shown. */
    caption: string;
    /** The red heading over the message; left out or empty, `subtitle` is disposed. */
    subtitle?: string;
    /** The `formatted_text` message, as shown. */
    message: string;
    /** The link's caption; left out, `link` is disposed. */
    linkTitle?: string;
    onLink?: () => void;
    /** The `illustration` bitmap's asset (`assetUri`); left out, it is disposed. */
    illustration?: string;
    onClose: () => void;
}

export const SimpleAlertView = ({ id, caption, subtitle, message, linkTitle, onLink, illustration, onClose }: SimpleAlertViewProps) => {
    const frame = useTemplateFrame({ id: `simple_alert_${id}`, modal: true, rememberPosition: false, closeButtonVisible: false });
    const { height: desktopHeight } = useViewportSize();
    const illustrated = !!illustration;
    const subtitled = !!subtitle;
    const arrangeAlert = useMemo(() => arrangeSimpleAlert(illustrated, subtitled, desktopHeight), [ illustrated, subtitled, desktopHeight ]);

    return (
        <ModalDialog>
            <TemplateWindow
                id={TEMPLATE}
                frame={frame}
                bindings={{
                    '': { caption },
                    subtitle: { visible: !!subtitle, caption: subtitle ?? '' },
                    message: { caption: message },
                    close_button: { onPointerTap: onClose },
                    link: { visible: !!linkTitle, caption: linkTitle ?? '', onPointerTap: onLink },
                    illustration: { visible: !!illustration, asset: illustration ?? '' },
                }}
                arrange={arrangeAlert}
            />
        </ModalDialog>
    );
};
