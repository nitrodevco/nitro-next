/**
 * The editor of a furni that opens a window for the user - build 140's `UnknownAbstractUbuntuWiredUI_ae4f22`
 * round the editor of the window's kind. Who may not change the room's wired sees it disabled. A dialog and
 * a keyboard also have a window id, which the room's wired tell several furni's windows apart by or name one
 * window by; a cutscene has its question's id instead.
 */
import { IWiredUi, WIRED_UI_CUTSCENE, WIRED_UI_KEYBOARD } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { closeWiredUiEditor, saveWiredUiEditor } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useTranslation } from '#base/context/system';
import { useWiredHasWritePermission } from '#base/context/wired';
import { useViewportSize } from '#base/theme';
import { WiredDisabled } from '#base/views/wired-setup/kit/WiredDisabled';
import { WiredFooter } from '#base/views/wired-setup/kit/WiredFooter';
import { WiredSection } from '#base/views/wired-setup/kit/WiredSection';
import { WiredSimpleList } from '#base/views/wired-setup/kit/WiredSimpleList';
import { WiredText } from '#base/views/wired-setup/kit/WiredText';
import { WiredTextInput } from '#base/views/wired-setup/kit/WiredTextInput';
import { WiredTradingFrame } from '#base/views/wired-trading/common/WiredTradingFrame';
import { normalizeWiredUiId, UBUNTU_WIRED_STYLE, WIRED_UI_ID_RESTRICT, wiredUiEditorDraft, wiredUiEditorResult } from '#base/wired';

import { WiredUiCutsceneEditor } from './WiredUiCutsceneEditor';
import { WiredUiDialogEditor } from './WiredUiDialogEditor';
import { WiredUiKeyboardEditor } from './WiredUiKeyboardEditor';

const DIALOG_WIDTH = 400;
const KEYBOARD_WIDTH = 460;
const CUTSCENE_WIDTH = 580;
const DESKTOP_SIDE_MARGIN = 24;
const DESKTOP_HEIGHT_MARGIN = 80;
const MIN_SCROLL_HEIGHT = 160;
const WINDOW_ID_MAX_LENGTH = 64;

export interface WiredUiEditorViewProps {
    ui: IWiredUi;
}

export const WiredUiEditorView = ({ ui }: WiredUiEditorViewProps) => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const desktop = useViewportSize();
    const editable = useWiredHasWritePermission();
    const [ draft, setDraft ] = useState(() => wiredUiEditorDraft(ui));
    const isKeyboard = ui.type === WIRED_UI_KEYBOARD;
    const isCutscene = ui.type === WIRED_UI_CUTSCENE;
    const onChange = (patch: Partial<IWiredUi>) => setDraft(current => ({ ...current, ...patch }));

    const footer = (
        <WiredFooter
            key="footer"
            onSave={() => saveWiredUiEditor(send, wiredUiEditorResult(draft))}
            onCancel={closeWiredUiEditor}
            saveDisabled={!editable}
        />
    );

    const editor = isCutscene
        ? (
                <WiredUiCutsceneEditor
                    ui={draft}
                    onChange={onChange}
                />
            )
        : isKeyboard
            ? (
                    <WiredUiKeyboardEditor
                        ui={draft}
                        editable={editable}
                        onChange={onChange}
                    />
                )
            : (
                    <WiredUiDialogEditor
                        ui={draft}
                        editable={editable}
                        onChange={onChange}
                    />
                );

    const sections = isCutscene
        ? [
                <WiredSection
                    key="editor"
                    title=""
                >
                    <WiredDisabled disabled={!editable}>{editor}</WiredDisabled>
                </WiredSection>,
            ]
        : [
                <WiredSection
                    key="editor"
                    title="${wired.ui.editor.title}"
                >
                    <WiredSimpleList>
                        <WiredText
                            text={isKeyboard ? '${wired.ui.keyboard.editor.description}' : '${wired.ui.editor.description}'}
                            color={UBUNTU_WIRED_STYLE.softTextColor}
                        />
                        <WiredDisabled disabled={!editable}>{editor}</WiredDisabled>
                    </WiredSimpleList>
                </WiredSection>,
                <WiredSection
                    key="window-id"
                    title="${wired.ui.window_id}"
                    collapsible
                    defaultCollapsed
                >
                    <WiredSimpleList>
                        <WiredText
                            text="${wired.ui.window_id.description}"
                            color={UBUNTU_WIRED_STYLE.softTextColor}
                        />
                        <WiredTextInput
                            value={draft.uniqueGroupOverrideId}
                            onChange={text => onChange({ uniqueGroupOverrideId: normalizeWiredUiId(text) })}
                            maxCharacters={WINDOW_ID_MAX_LENGTH}
                            restrict={WIRED_UI_ID_RESTRICT}
                            disabled={!editable}
                        />
                    </WiredSimpleList>
                </WiredSection>,
            ];

    const scrolls = isKeyboard || isCutscene;

    return (
        <WiredTradingFrame
            id="wired-ui-editor"
            title={t(`wired.ui.configuration.title.${ui.type}`)}
            width={scrolls ? Math.min(isCutscene ? CUTSCENE_WIDTH : KEYBOARD_WIDTH, desktop.width - DESKTOP_SIDE_MARGIN) : DIALOG_WIDTH}
            scroll={scrolls ? { minHeight: 0, maxHeight: Math.max(MIN_SCROLL_HEIGHT, desktop.height - DESKTOP_HEIGHT_MARGIN) } : undefined}
            rememberLocation
            onClose={closeWiredUiEditor}
            parts={isCutscene ? sections : [ ...sections, footer ]}
            stickyFooter={isCutscene ? footer : undefined}
        />
    );
};
