/**
 * The warning that a room's windows are its owner's and not Habbo's, up before the first of them in a
 * session - build 140's `UnknownClass_de264e` over `wired_ui_safety_warning_xml`, a modal dialog with no
 * close button whose OK counts down before it can be pressed.
 *
 * Build 147 also asks with it whether to skip the warning for good (`HabboUserDefinedRoomEvents.unk_56de98`,
 * from the other settings' `ignore_wired_ui_warning` checkbox): `ignore` puts the `wired.ui.safety.ignore.*`
 * texts in the frame's caption, the warning and the note, counts down on its own words and shows `cancel`
 * 6 under OK, the window then ending 12 under `cancel`. `cancel` closes it with nothing done.
 */
import { useEffect, useState } from 'react';

import { useTranslation } from '#base/context/system';
import { ModalDialog, TemplateWindow, TemplateWindows, useTemplateFrame } from '#base/theme';

const TEMPLATE = 'habbo-user-defined-room-events-com/wired_ui_safety_warning_xml';
const COUNTDOWN_SECONDS = 5;

const arrange = (ignore: boolean) => ({ root, find }: TemplateWindows) => {
    const warning = find('warning_text');
    const note = find('session_note');
    const acknowledge = find('acknowledge');
    const cancel = find('cancel');
    const window = root();
    const content = window?.children.find(child => child.frameContent);

    if (!warning || !note || !acknowledge || !window || !content) return;

    note.setY(warning.y + warning.height + 10);
    acknowledge.setY(note.y + note.height + 12);
    cancel?.setY(acknowledge.y + acknowledge.height + 6);

    const last = (ignore && cancel) ? cancel : acknowledge;

    window.setHeight(window.height + ((last.y + last.height + 12) - content.height));
};

export const WiredUiSafetyWarningView = ({ ignore = false, onConfirm, onCancel }: { ignore?: boolean; onConfirm: () => void; onCancel?: () => void }) => {
    const t = useTranslation();
    const frame = useTemplateFrame({ id: ignore ? 'wired_ui_safety_ignore' : 'wired_ui_safety_warning', modal: true, rememberPosition: false, closeButtonVisible: false });
    const [ secondsLeft, setSecondsLeft ] = useState(COUNTDOWN_SECONDS);
    const [ arrangeFor ] = useState(() => arrange(ignore));
    const waiting = secondsLeft > 0;

    useEffect(() => {
        if (!waiting) return;

        const timer = setInterval(() => setSecondsLeft(seconds => seconds - 1), 1000);

        return () => clearInterval(timer);
    }, [ waiting ]);

    const countdown = t(ignore ? 'wired.ui.safety.ignore.countdown' : 'wired.ui.safety.countdown', '', { seconds: String(secondsLeft) });

    return (
        <ModalDialog>
            <TemplateWindow
                id={TEMPLATE}
                frame={frame}
                arrange={arrangeFor}
                bindings={{
                    ...(ignore
                        ? {
                                '': { caption: '${wired.ui.safety.ignore.title}' },
                                warning_text: { caption: '${wired.ui.safety.ignore.message}' },
                                session_note: { caption: '${wired.ui.safety.ignore.note}' },
                                cancel: { visible: true, onPointerTap: onCancel },
                            }
                        : {}),
                    acknowledge: {
                        caption: waiting ? countdown : (ignore ? '${wired.ui.safety.ignore.confirm}' : '${wired.ui.safety.acknowledge}'),
                        disabled: waiting,
                        onPointerTap: waiting ? undefined : onConfirm,
                    },
                }}
            />
        </ModalDialog>
    );
};
