import { useEffect, useState } from 'react';

import { openClientLink } from '#base/commands';
import { useAlertIllustration } from '#base/context/client-modules';
import { useWebSocketContext } from '#base/context/communication';
import { systemDialogFrameId, SystemMessageDialog, SystemSimpleAlertDialog, useSystemStore, useWindowActions } from '#base/context/system';
import { loadTexture, ModalDialog, TemplateElement, TemplateItem, TemplateWindow, TemplateWindows, useTemplateFrame } from '#base/theme';
import { openWebPage } from '#base/utils';

import { SimpleAlertView } from './SimpleAlertView';

/**
 * The client-wide dialogs of the system store (`SystemDialogsSlice`), the newest on top: every
 * `simpleAlert` is a `SimpleAlertView`, and the alerts and confirmations are drawn here.
 */
export const SystemDialogsView = () => {
    const dialogs = useSystemStore(x => x.dialogs);

    return (
        <>
            {dialogs.map((dialog) => {
                if (dialog.kind === 'simpleAlert') {
                    return (
                        <SystemSimpleAlertView
                            key={dialog.id}
                            dialog={dialog}
                        />
                    );
                }

                return (
                    <SystemMessageDialogView
                        key={dialog.id}
                        dialog={dialog}
                    />
                );
            })}
        </>
    );
};

/**
 * `SimpleAlertDialog`'s behaviour around the view: `close_button` disposes it, which runs the
 * close callback; the link follows an `event:` url on the client's link bus and closes, opens any
 * other url as a web page and stays, and with no url runs the link callback and closes.
 */
const SystemSimpleAlertView = ({ dialog }: { dialog: SystemSimpleAlertDialog }) => {
    const { closeDialog } = useWindowActions();
    const { send } = useWebSocketContext();
    const linkUrl = dialog.linkUrl ?? '';
    const hasLink = !!dialog.linkTitle && (!!linkUrl || !!dialog.onLink);
    // A client module may give the alert another picture (`notifications.setIllustration`).
    const illustration = useAlertIllustration({ kind: 'alert', caption: dialog.caption, message: dialog.message, illustration: dialog.illustration });

    const close = () => {
        closeDialog(dialog.id);
        dialog.onClose?.();
    };

    const followLink = () => {
        if (linkUrl.length) {
            if (linkUrl.startsWith('event:')) {
                openClientLink(send, linkUrl.substring(6));
                close();
            } else {
                openWebPage(linkUrl);
            }

            return;
        }

        dialog.onLink?.();
        close();
    };

    return (
        <SimpleAlertView
            id={dialog.id}
            caption={dialog.caption}
            subtitle={dialog.subtitle}
            message={dialog.message}
            linkTitle={hasLink ? dialog.linkTitle : undefined}
            onLink={followLink}
            illustration={illustration}
            onClose={close}
        />
    );
};

/** `alert` passes no button flags, so `AlertDialog` keeps only `_alert_button_ok`; a confirmation has cancel and ok. */
const TEMPLATES = {
    alert: 'habbo-window-manager-com/habbo_window_alert_xml',
    confirm: 'habbo-window-manager-com/habbo_window_confirm_xml',
} as const;

/** `ConfirmDialog.unk_2bd26f`: the picture at most 96 wide and 72 high, 8 clear of the ok button and 12 from the text. */
const ILLUSTRATION_MAX_WIDTH = 96;
const ILLUSTRATION_MAX_HEIGHT = 72;
const ILLUSTRATION_BUTTON_GAP = 8;
const ILLUSTRATION_TEXT_GAP = 12;

/**
 * `unk_2bd26f`'s `_alert_illustration`: a static bitmap made in the window's content, its size the
 * picture's (`fitSizeToContents`) until it is measured, then stretched to the size it is given.
 */
const ILLUSTRATION_NAME = '_alert_illustration';
const ILLUSTRATION: TemplateElement = { tag: 'static_bitmap', name: ILLUSTRATION_NAME, x: 0, y: 0, width: 0, height: 0, vars: {}, children: [] };

const illustrationItem = (asset: string): TemplateItem => ({ key: 'illustration', from: ILLUSTRATION, bindings: { '': { asset, fitToBitmap: true } } });

/**
 * `unk_2bd26f` once the picture has its size (its first `WE_RESIZED`): shrunk to fit 96 wide and as
 * high as the text's top leaves above the ok button (72 at most), never enlarged; put at the text's
 * left, centred in that height; the window widened by its width and 12, and the text and the ok
 * button moved right by as much - the cancel link stays - and the window centred at its new size.
 */
const arrangeIllustration = ({ find, root }: TemplateWindows) => {
    const window = root();
    const illustration = find(ILLUSTRATION_NAME);
    const description = find('#DESCRIPTION');
    const ok = find('_alert_button_ok');

    if (!window || !illustration || !description || !ok || (illustration.width <= 0) || (illustration.height <= 0)) return;

    const room = Math.min(ILLUSTRATION_MAX_HEIGHT, ok.y - description.y - ILLUSTRATION_BUTTON_GAP);
    const scale = Math.min(1, ILLUSTRATION_MAX_WIDTH / illustration.width, room / illustration.height);
    const width = Math.max(1, Math.round(illustration.width * scale));
    const height = Math.max(1, Math.round(illustration.height * scale));
    const extra = width + ILLUSTRATION_TEXT_GAP;

    illustration.setWidth(width);
    illustration.setHeight(height);
    window.setWidth(window.width + extra);
    illustration.setX(description.x);
    illustration.setY(description.y + Math.floor((room - height) / 2));
    description.setX(description.x + extra);
    ok.setX(ok.x + extra);
};

/**
 * Whether a confirmation's picture has been fetched, or failed to be. Flash shows the dialog at
 * once and widens and centres it again when the picture arrives; a frame here is centred only
 * before it is first shown, so the dialog waits for the picture instead, and opens at its final
 * size where Flash's would have ended up.
 */
const useIllustrationFetched = (illustration: string | undefined) => {
    const [ fetched, setFetched ] = useState<string | undefined>(undefined);

    useEffect(() => {
        if (!illustration) return;

        let cancelled = false;

        void loadTexture(illustration).then(() => {
            if (!cancelled) setFetched(illustration);
        });

        return () => {
            cancelled = true;
        };
    }, [ illustration ]);

    return !illustration || (fetched === illustration);
};

/**
 * `window/utils/AlertDialog` and `ConfirmDialog` over `habbo_window_alert_xml` and
 * `habbo_window_confirm_xml`: the frame captioned with the title and the `DESCRIPTION`-tagged text
 * the message, centred (`window.center()`) - or, built by `alertWithModal` / `confirmWithModal`, a
 * modal dialog over the darkened desktop. An alert disposes its cancel and custom buttons. `WE_OK`
 * is the ok button; `WE_CANCEL` the header close and the cancel link. A confirmation given a
 * picture (build 145's `unk_2bd26f`) shows it left of the text.
 */
const SystemMessageDialogView = ({ dialog }: { dialog: SystemMessageDialog }) => {
    const { closeDialog } = useWindowActions();
    const illustration = (dialog.kind === 'confirm') ? dialog.illustration : undefined;
    const illustrationFetched = useIllustrationFetched(illustration);

    // `WE_CANCEL`: the header close and the cancel link.
    const cancel = () => {
        closeDialog(dialog.id);
        dialog.onCancel?.();
        dialog.onClose?.('WE_CANCEL');
    };

    // `WE_OK`.
    const confirm = () => {
        closeDialog(dialog.id);
        dialog.onConfirm?.();
        dialog.onClose?.('WE_OK');
    };

    const frame = useTemplateFrame({ id: systemDialogFrameId(dialog.id), modal: dialog.modal, centered: !dialog.modal, rememberPosition: false, onClose: cancel });

    if (!illustrationFetched) return null;

    const window = (
        <TemplateWindow
            id={TEMPLATES[dialog.kind]}
            frame={frame}
            arrange={illustration ? arrangeIllustration : undefined}
            bindings={{
                '': { caption: dialog.title, ...(illustration ? { added: [ illustrationItem(illustration) ] } : {}) },
                // `AlertDialog.summary` is set on the built window, so a text taller than the layout's grows the
                // frame with it (its `reflect_vertical_resize_to_parent`) and the buttons move down.
                '#DESCRIPTION': { caption: dialog.message, setCaptionAfterBuild: true },
                _alert_button_ok: { ...((dialog.okCaption !== undefined) ? { caption: dialog.okCaption } : {}), onPointerTap: confirm },
                _alert_button_cancel: { visible: dialog.kind === 'confirm', onPointerTap: cancel },
                ...((dialog.kind === 'alert') ? { _alert_button_custom: { visible: false } } : {}),
            }}
        />
    );

    return dialog.modal ? <ModalDialog>{window}</ModalDialog> : window;
};
