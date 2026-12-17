/**
 * A notification, warning or confirmation a wired opened for the user - build 140's `UnknownClass_32d2ac`
 * over `wired_ui_dialog_xml`. It opens in the middle of the screen, and its buttons and its close button each
 * send their input; whether that also takes it down is the room's to say (`sendWiredUiInput`).
 */
import type { IWiredUi } from '@nitrodevco/nitro-packets';

import { closeWiredUi, sendWiredUiInput } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { TemplateWindow, useTemplateFrame } from '#base/theme';
import { WIRED_UI_INPUT_PRIMARY, WIRED_UI_INPUT_SECONDARY } from '#base/wired';

import { WiredUiDialogIcon } from './WiredUiDialogIcon';
import { arrangeWiredUiDialog, WIRED_UI_DIALOG_TEMPLATE, wiredUiDialogBindings, wiredUiDialogLook } from './wiredUiDialogWindow';

export interface WiredUiDialogViewProps {
    ui: IWiredUi;
}

export const WiredUiDialogView = ({ ui }: WiredUiDialogViewProps) => {
    const { send } = useWebSocketContext();
    const frame = useTemplateFrame({
        id: `wired_ui_dialog_${ui.furniId}`,
        centered: true,
        rememberPosition: false,
        onClose: () => closeWiredUi(send, ui.furniId),
    });
    const bindings = wiredUiDialogBindings(ui);
    const onPrimary = () => sendWiredUiInput(send, ui.furniId, WIRED_UI_INPUT_PRIMARY);

    return (
        <TemplateWindow
            id={WIRED_UI_DIALOG_TEMPLATE}
            frame={frame}
            bindings={{
                ...bindings,
                '': { ...bindings[''], headerChildren: <WiredUiDialogIcon asset={wiredUiDialogLook(ui.type).icon} /> },
                single_button: { ...bindings.single_button, onPointerTap: onPrimary },
                primary_button: { ...bindings.primary_button, onPointerTap: onPrimary },
                secondary_button: { ...bindings.secondary_button, onPointerTap: () => sendWiredUiInput(send, ui.furniId, WIRED_UI_INPUT_SECONDARY) },
            }}
            arrange={windows => arrangeWiredUiDialog(windows)}
        />
    );
};
