/**
 * The on-screen keyboard a wired opened for the user - build 140's `UnknownClass_3ae1e1` with its keys
 * (`UnknownClass_133dd9`) over `wired_ui_keyboard_xml`: pressed with the mouse or with the user's own
 * keyboard, which is this window's while nothing is being typed elsewhere (`WiredKeyboardInput`). The button
 * in the close button's place makes the window see-through and back.
 */
import type { IWiredUi } from '@nitrodevco/nitro-packets';
import { useEffect, useState } from 'react';

import { focusChatInput, sendWiredUiInput } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useUserStore } from '#base/context/user';
import { Box, GetDesktopSize, TemplateItem, TemplateWindow, TemplateWindows, useLatest, useTemplateFrame } from '#base/theme';
import { isWiredArrowKey, layoutWiredKeyboard, WiredKeyboardInput, wiredKeyLabel, wiredKeyOnKeyboard } from '#base/wired';

import { WiredKeyArrowIcon } from './WiredKeyArrowIcon';
import { WiredUiDialogIcon } from './WiredUiDialogIcon';

const TEMPLATE = 'habbo-user-defined-room-events-com/wired_ui_keyboard_xml';

/** The frame's margins round its content. */
const FRAME_WIDTH = 6;
const FRAME_HEIGHT = 53;
const RIGHT_MARGIN = 100;

const PRESSED_KEY_COLOR = 4290306812;
const KEY_COLOR = 4294967295;
const TRANSPARENT_BLEND = 0.3;

/** The keys' backdrop, which the window has under its content and a little above it. */
const arrange = ({ root, find }: TemplateWindows) => {
    const content = root()?.children.find(child => child.frameContent);

    if (content) find('keyboard_background')?.setRectangle(0, -3, content.width, content.height + 2);
};

export interface WiredUiKeyboardViewProps {
    ui: IWiredUi;
}

export const WiredUiKeyboardView = ({ ui }: WiredUiKeyboardViewProps) => {
    const { send } = useWebSocketContext();
    const keyboardLayout = useUserStore(x => x.keyboardLayout);
    const [ layout ] = useState(() => layoutWiredKeyboard(ui));
    const [ pressed, setPressed ] = useState<number[]>([]);
    const [ transparent, setTransparent ] = useState(false);
    const width = layout.width + FRAME_WIDTH;
    const height = layout.height + FRAME_HEIGHT;
    const sendInput = useLatest((input: string) => sendWiredUiInput(send, ui.furniId, input));
    const [ input ] = useState(() => new WiredKeyboardInput({
        ui,
        shown: layout.keys.map(key => key.code),
        keyboardLayout,
        sendInput: name => sendInput.current(name),
        onPressed: setPressed,
        focusChat: focusChatInput,
    }));
    const [ position ] = useState(() => {
        const desktop = GetDesktopSize();

        return { x: Math.max(0, desktop.width - width - RIGHT_MARGIN), y: Math.max(0, Math.floor((desktop.height - height) / 2)) };
    });
    const frame = useTemplateFrame({
        id: `wired_ui_keyboard_${ui.furniId}`,
        defaultPosition: position,
        rememberPosition: false,
        closeButtonVisible: false,
        onPointerDown: () => input.takeFocus(),
        headerChildren: (
            <Box layout={{ position: 'absolute', right: 9, top: 22, width: 19, height: 20 }}>
                <TemplateWindow
                    id={TEMPLATE}
                    part="transparency_button"
                    bindings={{ '': { onPointerTap: () => setTransparent(value => !value) } }}
                />
            </Box>
        ),
    });

    useEffect(() => input.attach(), [ input ]);
    useEffect(() => input.setKeyboardLayout(keyboardLayout), [ input, keyboardLayout ]);

    const keys = layout.keys.map((key): TemplateItem => {
        const isArrow = isWiredArrowKey(key.code);
        const isPressed = pressed.includes(key.code);

        return {
            key: String(key.code),
            from: 'key_template',
            bindings: {
                '': {
                    caption: isArrow ? '' : wiredKeyLabel(wiredKeyOnKeyboard(ui, key.code, keyboardLayout)),
                    color: isPressed ? PRESSED_KEY_COLOR : KEY_COLOR,
                    pressed: isPressed,
                    disabled: !key.enabled,
                    onPointerDown: () => input.pressKey(key.code),
                    onPointerUp: () => input.releaseKey(key.code),
                    onPointerOut: () => input.releaseKey(key.code),
                    children: isArrow && (
                        <WiredKeyArrowIcon
                            code={key.code}
                            width={key.width}
                            height={key.height}
                            disabled={!key.enabled}
                        />
                    ),
                },
            },
            arrange: ({ root }) => {
                const button = root();

                if (!button) return;

                button.minWidth = key.width;
                button.maxWidth = key.width;
                button.setRectangle(key.x, key.y, key.width, key.height);
            },
        };
    });

    return (
        <TemplateWindow
            id={TEMPLATE}
            frame={frame}
            width={width}
            height={height}
            arrange={arrange}
            bindings={{
                '': {
                    caption: ui.title || '${wired.ui.default.title.3}',
                    blend: transparent ? TRANSPARENT_BLEND : 1,
                    added: keys,
                    // `header_icon` widened to 38 and moved 4 left.
                    headerChildren: (
                        <WiredUiDialogIcon
                            asset="habbo-window-manager-com-dialog_icons_keyboard"
                            left={19}
                            width={38}
                        />
                    ),
                },
                transparency_button: { visible: false },
                keyboard_focus: { visible: false },
                key_template: { visible: false },
            }}
        />
    );
};
