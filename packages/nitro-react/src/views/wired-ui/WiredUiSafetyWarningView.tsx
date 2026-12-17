/**
 * The warning that a room's windows are its owner's and not Habbo's, up before the first of them in a
 * session - build 140's `UnknownClass_de264e` over `wired_ui_safety_warning_xml`, a modal dialog with no
 * close button whose OK counts down before it can be pressed.
 */
import { useEffect, useState } from 'react';

import { acknowledgeWiredUiSafetyWarning } from '#base/commands';
import { useTranslation } from '#base/context/system';
import { ModalDialog, TemplateWindow, TemplateWindows, useTemplateFrame } from '#base/theme';

const TEMPLATE = 'habbo-user-defined-room-events-com/wired_ui_safety_warning_xml';
const COUNTDOWN_SECONDS = 5;

const arrange = ({ root, find }: TemplateWindows) => {
    const warning = find('warning_text');
    const note = find('session_note');
    const acknowledge = find('acknowledge');
    const window = root();
    const content = window?.children.find(child => child.frameContent);

    if (!warning || !note || !acknowledge || !window || !content) return;

    note.setY(warning.y + warning.height + 10);
    acknowledge.setY(note.y + note.height + 12);
    window.setHeight(window.height + ((acknowledge.y + acknowledge.height + 12) - content.height));
};

export const WiredUiSafetyWarningView = () => {
    const t = useTranslation();
    const frame = useTemplateFrame({ id: 'wired_ui_safety_warning', modal: true, rememberPosition: false, closeButtonVisible: false });
    const [ secondsLeft, setSecondsLeft ] = useState(COUNTDOWN_SECONDS);
    const waiting = secondsLeft > 0;

    useEffect(() => {
        if (!waiting) return;

        const timer = setInterval(() => setSecondsLeft(seconds => seconds - 1), 1000);

        return () => clearInterval(timer);
    }, [ waiting ]);

    return (
        <ModalDialog>
            <TemplateWindow
                id={TEMPLATE}
                frame={frame}
                arrange={arrange}
                bindings={{
                    acknowledge: {
                        caption: waiting ? t('wired.ui.safety.countdown', '', { seconds: String(secondsLeft) }) : '${wired.ui.safety.acknowledge}',
                        disabled: waiting,
                        onPointerTap: waiting ? undefined : acknowledgeWiredUiSafetyWarning,
                    },
                }}
            />
        </ModalDialog>
    );
};
