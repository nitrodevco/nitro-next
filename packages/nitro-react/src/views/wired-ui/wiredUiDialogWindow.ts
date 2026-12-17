/**
 * How a wired's notification, warning or confirmation dresses its `wired_ui_dialog_xml` window - build 140's
 * `UnknownClass_2b6adc`, which the window itself and the preview in its editor both are.
 */
import { IWiredUi, WIRED_UI_CONFIRMATION, WIRED_UI_NOTIFICATION, WIRED_UI_WARNING } from '@nitrodevco/nitro-packets';
import { applyChatColourToChat, applyChatMarkupToElements } from '@nitrodevco/nitro-theme/chat';

import type { TemplateBinding, TemplateBindings, TemplateWindows } from '#base/theme';

export const WIRED_UI_DIALOG_TEMPLATE = 'habbo-user-defined-room-events-com/wired_ui_dialog_xml';

/** The body's own text colour, which picks the markup's palette. */
const BODY_TEXT_COLOR = 0;

const SINGLE_BUTTON_MIN_WIDTH = 160;
const SINGLE_BUTTON_PADDING = 24;
const BUTTON_GAP = 10;
const SIDE_MARGIN = 16;

interface WiredUiDialogLook {
    color: number;
    icon: string;
    titleColor: number;
}

const LOOKS: Readonly<Record<number, WiredUiDialogLook>> = {
    [WIRED_UI_NOTIFICATION]: { color: 4285712001, icon: 'habbo-window-manager-com-dialog_icons_information', titleColor: 0xFFFFFF },
    [WIRED_UI_WARNING]: { color: 4294954056, icon: 'habbo-window-manager-com-dialog_icons_warning', titleColor: 0 },
    [WIRED_UI_CONFIRMATION]: { color: 4283279313, icon: 'habbo-window-manager-com-dialog_icons_confirmation', titleColor: 0xFFFFFF },
};

export const wiredUiDialogLook = (type: number): WiredUiDialogLook => LOOKS[type] ?? LOOKS[WIRED_UI_CONFIRMATION];

/** The body's text: as typed, or its html when it uses the chat's markup. */
const bodyBinding = (body: string): TemplateBinding => {
    const escaped = body.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const markup = applyChatColourToChat(applyChatMarkupToElements(escaped, BODY_TEXT_COLOR, false), BODY_TEXT_COLOR);

    return (markup === escaped) ? { caption: body } : { htmlText: markup.replace(/\r\n|\r|\n/g, '<br>') };
};

export const wiredUiDialogBindings = (ui: Pick<IWiredUi, 'type' | 'title' | 'body' | 'primaryButtonLabel' | 'secondaryButtonLabel' | 'showSecondaryButton'>): TemplateBindings => {
    const { color, titleColor } = wiredUiDialogLook(ui.type);
    const colored = (ui.type === WIRED_UI_WARNING) || (ui.type === WIRED_UI_CONFIRMATION);
    const primary: TemplateBinding = {
        caption: ui.primaryButtonLabel || `\${wired.ui.default.primary.${ui.type}}`,
        color: colored ? color : 0xFFFFFFFF,
        labelStyle: colored ? 'button_shiny_bold' : 'button_shiny_regular',
        labelColor: (ui.type === WIRED_UI_CONFIRMATION) ? 0xFFFFFF : 0,
    };

    return {
        '': { color, labelColor: titleColor },
        message_title: { caption: ui.title || `\${wired.ui.default.title.${ui.type}}` },
        body: bodyBinding(ui.body),
        single_buttons: { visible: !ui.showSecondaryButton },
        double_buttons: { visible: ui.showSecondaryButton },
        single_button: primary,
        primary_button: primary,
        secondary_button: { caption: ui.secondaryButtonLabel || `\${wired.ui.default.secondary.${ui.type}}` },
    };
};

/**
 * `layout`: one button as wide as its caption needs - no wider than `maxSingleWidth`, when the editor keeps
 * room for its own beside it - or two that share the row.
 */
export const arrangeWiredUiDialog = ({ find }: TemplateWindows, maxSingleWidth = 0): void => {
    const contentWidth = find('separator')?.width ?? 0;
    const innerWidth = contentWidth - (SIDE_MARGIN * 2);
    const place = (name: string, width: number, x: number) => {
        const button = find(name);

        if (!button) return;

        button.minWidth = width;
        button.maxWidth = width;
        button.setWidth(width);
        button.setX(x);
    };

    const limit = (maxSingleWidth > 0) ? Math.min(innerWidth, maxSingleWidth) : innerWidth;
    const singleWidth = Math.min(limit, Math.max(SINGLE_BUTTON_MIN_WIDTH, Math.ceil(find('single_button')?.textWidth ?? 0) + SINGLE_BUTTON_PADDING));
    const halfWidth = Math.floor((innerWidth - BUTTON_GAP) / 2);

    place('single_button', singleWidth, Math.floor((contentWidth - singleWidth) / 2));
    place('secondary_button', halfWidth, SIDE_MARGIN);
    place('primary_button', halfWidth, contentWidth - SIDE_MARGIN - halfWidth);
};
