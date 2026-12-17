/**
 * The editor of a wired's keyboard - build 140's `UnknownWiredUIPreset_cb5f01`: the window's title, a
 * keyboard to pick its keys on, and whether W, A, S and D are the arrows and a held key repeats. The tooltip
 * of a key is the input its trigger goes by. T is the chat's and cannot be picked.
 */
import type { IWiredUi } from '@nitrodevco/nitro-packets';
import { Container } from 'pixi.js';
import { useState } from 'react';

import { Box, Button, toCssHexColor, useLayoutSize } from '#base/theme';
import { useWiredCaption } from '#base/views/wired-setup/kit/useWiredCaption';
import { WiredCheckboxOption } from '#base/views/wired-setup/kit/WiredCheckboxOption';
import { WiredNamedTextInput } from '#base/views/wired-setup/kit/WiredNamedTextInput';
import { useWiredStyle } from '#base/views/wired-setup/kit/WiredStyleContext';
import { WiredText } from '#base/views/wired-setup/kit/WiredText';
import { isWiredArrowKey, layoutWiredKeyPicker, toggleWiredUiKey, WIRED_KEY_CHAT, WIRED_KEY_ROWS, WIRED_KEYS_ARROWS, WIRED_PICKER_KEY_HEIGHT, wiredKeyLabel, wiredKeyPick, wiredKeyUnits } from '#base/wired';

import { WiredKeyArrowIcon } from './WiredKeyArrowIcon';

const PICKED_KEY_COLOR = toCssHexColor(4288599794);
const GROUP_GAP = 10;
const TITLE_MAX_LENGTH = 80;

export interface WiredUiKeyboardEditorProps {
    ui: IWiredUi;
    editable: boolean;
    onChange: (patch: Partial<IWiredUi>) => void;
}

export const WiredUiKeyboardEditor = ({ ui, editable, onChange }: WiredUiKeyboardEditorProps) => {
    const style = useWiredStyle();
    const caption = useWiredCaption();
    const [ node, setNode ] = useState<Container | null>(null);
    const { width } = useLayoutSize(node);
    const picker = layoutWiredKeyPicker(WIRED_KEY_ROWS, WIRED_KEYS_ARROWS, wiredKeyUnits, Math.floor(width));
    const note = (text: string) => (
        <WiredText
            text={text}
            color={style.softTextColor}
        />
    );

    return (
        <Box
            ref={setNode}
            layout={{ flexDirection: 'column', alignSelf: 'stretch', alignItems: 'stretch' }}
        >
            <WiredNamedTextInput
                name="${wired.ui.title}"
                value={ui.title}
                onChange={title => onChange({ title })}
                maxCharacters={TITLE_MAX_LENGTH}
            />
            <Box layout={{ position: 'relative', height: picker.height, marginTop: GROUP_GAP, marginBottom: GROUP_GAP, flexShrink: 0 }}>
                {(width > 0) && picker.keys.map(({ code, x, y, width: keyWidth }) => {
                    const { selected, pickable, input } = wiredKeyPick(ui, code);
                    const disabled = !editable || !pickable;

                    return (
                        <Button
                            key={code}
                            variant={style.templates.button.variant}
                            textStyle={style.templates.button.textStyle}
                            tintColor={selected ? PICKED_KEY_COLOR : undefined}
                            disabled={disabled}
                            tooltip={(code === WIRED_KEY_CHAT) ? caption('${wired.ui.keyboard.chat_shortcut}') : input}
                            onPointerTap={disabled ? undefined : () => onChange({ keys: toggleWiredUiKey(ui.keys, code) })}
                            layout={{ position: 'absolute', left: x, top: y, width: keyWidth, minWidth: keyWidth, height: WIRED_PICKER_KEY_HEIGHT, minHeight: WIRED_PICKER_KEY_HEIGHT }}
                        >
                            {isWiredArrowKey(code)
                                ? (
                                        <WiredKeyArrowIcon
                                            code={code}
                                            width={keyWidth}
                                            height={WIRED_PICKER_KEY_HEIGHT}
                                            disabled={disabled}
                                        />
                                    )
                                : wiredKeyLabel(code)}
                        </Button>
                    );
                })}
            </Box>
            <WiredCheckboxOption
                label="${wired.ui.keyboard.bind_wasd}"
                extra={note('${wired.ui.keyboard.bind_wasd.note}')}
                selected={ui.bindWasdToArrows}
                onToggle={bindWasdToArrows => onChange({ bindWasdToArrows })}
                last={false}
            />
            <WiredCheckboxOption
                label="${wired.ui.keyboard.repeat_trigger}"
                extra={note('${wired.ui.keyboard.repeat_trigger.note}')}
                selected={ui.repeatTriggerWhenPressed}
                onToggle={repeatTriggerWhenPressed => onChange({ repeatTriggerWhenPressed })}
            />
        </Box>
    );
};
