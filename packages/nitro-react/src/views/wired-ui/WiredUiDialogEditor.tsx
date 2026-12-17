/**
 * The editor of a notification, a warning or a confirmation: the window itself, whose texts are edited by a
 * double click on them - build 140's `UnknownWiredUIPreset_0e8440` with its fields (`UnknownClass_cf036c`).
 * Enter, or Ctrl+Enter in the body, and a press elsewhere keep what was typed; Escape does not. A warning's
 * second button is added with the "+" and removed with the cross that comes up over it.
 */
import type { IWiredUi } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { useTranslation } from '#base/context/system';
import { Box, LayoutWindow, TemplateBinding, TemplateElement, TemplateItem, TemplateWindow, TemplateWindows, toCssHexColor } from '#base/theme';
import { WiredButton } from '#base/views/wired-setup/kit/WiredButton';
import { WiredFlow } from '#base/views/wired-setup/kit/WiredFlow';
import { WiredInputField } from '#base/views/wired-setup/kit/WiredInputField';
import { useWiredStyle } from '#base/views/wired-setup/kit/WiredStyleContext';
import { WiredTradeRuleCloseButton } from '#base/views/wired-trading/common/WiredTradeRuleEditor';
import { canToggleWiredUiSecondButton, editedWiredUiButtonLabel, WIRED_UI_INPUT_PRIMARY, WIRED_UI_INPUT_SECONDARY, wiredUiInputPrefix } from '#base/wired';

import { WiredUiDialogIcon } from './WiredUiDialogIcon';
import { arrangeWiredUiDialog, WIRED_UI_DIALOG_TEMPLATE, wiredUiDialogBindings, wiredUiDialogLook } from './wiredUiDialogWindow';
import { WiredUiLabelInput } from './WiredUiLabelInput';

/** The preview's size, its template's. */
const WIDTH = 360;
const HEIGHT = 254;
const BODY_HEIGHT = 110;

const FIELD_MIN_HEIGHT = 22;
const ADD_BUTTON_WIDTH = 26;
const ADD_BUTTON_HEIGHT = 24;
const ADD_BUTTON_LEFT = 16;
const REMOVE_BUTTON_SIZE = 15;
const REMOVE_BUTTON_RAISE = 6;

type FieldName = 'title' | 'body' | 'primaryButtonLabel' | 'secondaryButtonLabel';

/** The window each field is edited over; the first button is two, of which one shows. */
type Target = 'message_title' | 'body_scroll' | 'single_button' | 'primary_button' | 'secondary_button';

const TARGETS: readonly { target: Target; field: FieldName; maxLength: number }[] = [
    { target: 'message_title', field: 'title', maxLength: 80 },
    { target: 'body_scroll', field: 'body', maxLength: 2000 },
    { target: 'single_button', field: 'primaryButtonLabel', maxLength: 40 },
    { target: 'primary_button', field: 'primaryButtonLabel', maxLength: 40 },
    { target: 'secondary_button', field: 'secondaryButtonLabel', maxLength: 40 },
];

const regionOf = (name: string): TemplateElement => ({ tag: 'region', name, x: 0, y: 0, width: 0, height: 0, vars: {}, params: { events: [ 'input' ] }, children: [] });

const FIELD_REGIONS = Object.fromEntries(TARGETS.map(({ target }) => [ target, regionOf(`edit_${target}`) ])) as Record<Target, TemplateElement>;
const ADD_BUTTON = regionOf('add_secondary_button');
const REMOVE_BUTTON = regionOf('remove_secondary_button');

/** Where a window is in the dialog's content. */
const placeInContent = (window: LayoutWindow): { x: number; y: number } => {
    let { x, y } = window;

    for (let parent = window.parent; parent && !parent.frameContent; parent = parent.parent) {
        x += parent.x;
        y += parent.y;
    }

    return { x, y };
};

export interface WiredUiDialogEditorProps {
    ui: IWiredUi;
    editable: boolean;
    onChange: (patch: Partial<IWiredUi>) => void;
}

export const WiredUiDialogEditor = ({ ui, editable, onChange }: WiredUiDialogEditorProps) => {
    const t = useTranslation();
    const style = useWiredStyle();
    const [ editing, setEditing ] = useState<{ target: Target; text: string } | null>(null);
    const [ overSecondButton, setOverSecondButton ] = useState(false);
    const [ overRemove, setOverRemove ] = useState(false);
    const active = editable ? editing : null;
    const canToggle = editable && canToggleWiredUiSecondButton(ui);
    const canAdd = canToggle && !ui.showSecondaryButton;
    const canRemove = canToggle && ui.showSecondaryButton && (overSecondButton || overRemove);

    /** The button's label as it shows, its default one included. */
    const shownLabel = (field: FieldName) => ui[field] || t(`wired.ui.default.${(field === 'secondaryButtonLabel') ? 'secondary' : 'primary'}.${ui.type}`);

    const isLabel = (field: FieldName) => (field === 'primaryButtonLabel') || (field === 'secondaryButtonLabel');

    const commit = () => {
        const edited = TARGETS.find(({ target }) => target === active?.target);

        setEditing(null);
        setOverSecondButton(false);

        if (!active || !edited) return;

        onChange({ [edited.field]: isLabel(edited.field) ? editedWiredUiButtonLabel(ui[edited.field], shownLabel(edited.field), active.text) : active.text });
    };

    const cancel = () => {
        setEditing(null);
        setOverSecondButton(false);
    };

    const toggleSecondButton = (showSecondaryButton: boolean) => {
        setOverSecondButton(false);
        setOverRemove(false);
        onChange({ showSecondaryButton });
    };

    const dialogBindings = wiredUiDialogBindings(ui);

    const inputOf = (target: Target, field: FieldName, maxLength: number) => {
        if (active?.target !== target) return undefined;

        const onKeyDown = (event: KeyboardEvent): boolean => {
            if ((event.key !== 'Escape') && ((event.key !== 'Enter') || ((field === 'body') && !event.ctrlKey))) return false;

            event.stopPropagation();

            if (event.key === 'Escape') cancel();
            else commit();

            return true;
        };
        const onText = (text: string) => setEditing({ target, text });

        if (isLabel(field)) {
            const look: TemplateBinding = (field === 'primaryButtonLabel') ? dialogBindings.primary_button : {};

            return (
                <WiredUiLabelInput
                    value={active.text}
                    onChange={onText}
                    onKeyDown={onKeyDown}
                    onBlur={commit}
                    textStyle={look.labelStyle ?? 'button_shiny_regular'}
                    textColor={toCssHexColor(look.labelColor ?? 0)}
                    lineColor={style.frameColor}
                    maxLength={maxLength}
                />
            );
        }

        return (
            <Box layout={{ position: 'absolute', left: 0, top: 0, width: '100%', flexDirection: 'column' }}>
                <WiredFlow direction="column">
                    <WiredInputField
                        value={active.text}
                        onChange={onText}
                        multiline={field === 'body'}
                        height={(field === 'body') ? BODY_HEIGHT : undefined}
                        maxCharacters={maxLength}
                        charLimitWarning={field === 'body'}
                        selection={{
                            onChange: () => {},
                            after: { start: 0, end: active.text.length, requestId: 1 },
                            focused: true,
                            onFocusChange: (focused) => {
                                if (!focused) commit();
                            },
                            onKeyDown,
                        }}
                    />
                </WiredFlow>
            </Box>
        );
    };

    const isShown = (target: Target) => ((target === 'single_button') ? !ui.showSecondaryButton : (((target !== 'primary_button') && (target !== 'secondary_button')) || ui.showSecondaryButton));

    const fieldBinding = ({ target, field, maxLength }: typeof TARGETS[number]): TemplateBinding => {
        const tooltip = isLabel(field)
            ? `${wiredUiInputPrefix(ui)}.${(field === 'primaryButtonLabel') ? WIRED_UI_INPUT_PRIMARY : WIRED_UI_INPUT_SECONDARY}`
            : '${wired.ui.editor.edit}';
        const isEdited = active?.target === target;

        return {
            tooltip: (editable && !isEdited) ? tooltip : undefined,
            onDoubleClick: (editable && !isEdited) ? () => setEditing({ target, text: isLabel(field) ? shownLabel(field) : ui[field] }) : undefined,
            ...((target === 'secondary_button') && { onPointerOver: () => setOverSecondButton(true), onPointerOut: () => setOverSecondButton(false) }),
            children: inputOf(target, field, maxLength),
        };
    };

    // Over the window, each on its own text. The body's is there while it is edited: until then the text
    // itself, as high as its list, takes the double click, so the wheel still scrolls it.
    const added: TemplateItem[] = TARGETS.filter(({ target }) => isShown(target) && ((target !== 'body_scroll') || (active?.target === target))).map(each => ({
        key: each.target,
        from: FIELD_REGIONS[each.target],
        bindings: { '': fieldBinding(each) },
    }));

    if (canAdd) {
        added.push({
            key: 'add',
            from: ADD_BUTTON,
            bindings: {
                '': {
                    children: (
                        <Box layout={{ position: 'absolute', left: 0, top: 0, width: ADD_BUTTON_WIDTH, height: ADD_BUTTON_HEIGHT, flexDirection: 'row' }}>
                            <WiredFlow direction="row">
                                <WiredButton
                                    label="+"
                                    tooltip="${wired.ui.editor.add_button}"
                                    onPress={() => toggleSecondButton(true)}
                                />
                            </WiredFlow>
                        </Box>
                    ),
                },
            },
        });
    }

    if (canRemove) {
        added.push({
            key: 'remove',
            from: REMOVE_BUTTON,
            bindings: {
                '': {
                    onPointerOver: () => setOverRemove(true),
                    onPointerOut: () => setOverRemove(false),
                    children: (
                        <WiredTradeRuleCloseButton
                            etched
                            tooltip={t('wired.ui.editor.remove_button')}
                            onPress={() => toggleSecondButton(false)}
                            layout={{ left: 0, top: 0 }}
                        />
                    ),
                },
            },
        });
    }

    const arrange = (windows: TemplateWindows) => {
        const { find } = windows;
        const contentWidth = find('separator')?.width ?? 0;

        arrangeWiredUiDialog(windows, canAdd ? (contentWidth - (2 * (ADD_BUTTON_LEFT + 10 + ADD_BUTTON_WIDTH))) : 0);

        const scroll = find('body_scroll');
        const body = find('body');

        if (scroll && body) {
            body.minHeight = scroll.height;
            body.setHeight(scroll.height);
        }

        for (const { target, field } of TARGETS) {
            const region = find(`edit_${target}`);
            const over = find(target);

            if (!region || !over) continue;

            const { x, y } = placeInContent(over);
            const raise = ((field === 'title') && (active?.target === target)) ? 4 : 0;

            region.setRectangle(x, y - raise, over.width, Math.max(FIELD_MIN_HEIGHT, over.height) + raise);
        }

        const single = find('edit_single_button');
        const second = find('edit_secondary_button');

        if (single) find('add_secondary_button')?.setRectangle(ADD_BUTTON_LEFT, single.y, ADD_BUTTON_WIDTH, ADD_BUTTON_HEIGHT);
        if (second) find('remove_secondary_button')?.setRectangle((second.x + second.width) - REMOVE_BUTTON_SIZE, second.y - REMOVE_BUTTON_RAISE, REMOVE_BUTTON_SIZE, REMOVE_BUTTON_SIZE);
    };

    const body = TARGETS[1];
    const labelBinding = (target: Target): TemplateBinding => ({ ...dialogBindings[target], labelVisible: active?.target !== target });

    return (
        <Box layout={{ flexDirection: 'row', justifyContent: 'center', alignSelf: 'stretch' }}>
            <Box layout={{ position: 'relative', width: WIDTH, height: HEIGHT, flexShrink: 0 }}>
                <TemplateWindow
                    id={WIRED_UI_DIALOG_TEMPLATE}
                    arrange={arrange}
                    bindings={{
                        ...dialogBindings,
                        '': { ...dialogBindings[''], added, headerChildren: <WiredUiDialogIcon asset={wiredUiDialogLook(ui.type).icon} /> },
                        message_title: { ...dialogBindings.message_title, visible: active?.target !== 'message_title' },
                        body_scroll: { visible: active?.target !== 'body_scroll' },
                        body: { ...(ui.body ? dialogBindings.body : { caption: '${wired.ui.editor.empty_body}' }), ...fieldBinding(body) },
                        single_button: labelBinding('single_button'),
                        primary_button: labelBinding('primary_button'),
                        secondary_button: labelBinding('secondary_button'),
                    }}
                />
            </Box>
        </Box>
    );
};
