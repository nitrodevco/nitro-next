/**
 * The choices a wired puts to the user over the room - build 140's `UnknownClass_bf5e59`, drawn by
 * `UnknownClass_3f4bcb` with its choices (`UnknownClass_220b04`) from `wired_ui_cutscene_xml`: a title over
 * its choices at the bottom of the screen, as high as they need, with pages past five. It is no frame and
 * has no close button; a choice the room takes closes it.
 */
import { useState } from 'react';

import { sendWiredUiInput } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { Box, LayoutWindow, TemplateBinding, TemplateItem, TemplateWindow, TemplateWindows, useViewportSize, useWindowActivation } from '#base/theme';
import { WIRED_CUTSCENE_OPTION_MIN_HEIGHT, WIRED_CUTSCENE_OPTION_SPACING, WIRED_CUTSCENE_PAGE_SIZE, wiredCutsceneBounds, wiredCutsceneListHeight, wiredCutsceneOptionHeight, wiredCutscenePage, wiredUiOptionInput, WiredUiWindow } from '#base/wired';

import { useWiredChoicePress } from './useWiredChoicePress';

const TEMPLATE = 'habbo-user-defined-room-events-com/wired_ui_cutscene_xml';
const PREVIOUS_PAGE = 'previous_page';
const NEXT_PAGE = 'next_page';
const PAGE_BUTTON_MAX_WIDTH = 132;
const BOTTOM_MARGIN = 18;
/** What the choices leave for the scrollbar beside them. */
const SCROLLBAR_SPACE = 12;

export interface WiredUiCutsceneViewProps {
    window: WiredUiWindow;
    /** A cinematic's bars are over the room: the window keeps clear of the lower one. */
    cinematicBars: boolean;
}

export const WiredUiCutsceneView = ({ window: { ui, pendingRequestId }, cinematicBars }: WiredUiCutsceneViewProps) => {
    const { send } = useWebSocketContext();
    const desktop = useViewportSize();
    const { zIndex, onPointerDown } = useWindowActivation(`wired_ui_cutscene_${ui.furniId}`);
    const [ page, setPage ] = useState(0);
    const { isPressed, variantOf, handlersOf } = useWiredChoicePress();
    const bounds = wiredCutsceneBounds(desktop, cinematicBars);
    const { paged, pageCount, start, count } = wiredCutscenePage(ui.options.length, page);
    const shown = ui.options.slice(start, start + count).map((option, index) => ({ key: `option_${start + index}`, text: option.text, input: wiredUiOptionInput(ui, start + index) }));

    const options = shown.map(({ key, text, input }): TemplateItem => ({
        key,
        from: 'option_template',
        bindings: {
            '': { ...handlersOf(key), visible: true, onPointerTap: () => sendWiredUiInput(send, ui.furniId, input) },
            choice: { style: variantOf(key) },
            label: { caption: text },
        },
    }));

    const pageButton = (name: string, enabled: boolean, step: number): TemplateBinding => ({
        ...(enabled && handlersOf(name)),
        disableSection: !enabled,
        onPointerTap: () => {
            if (enabled && !pendingRequestId) setPage(page + step);
        },
    });

    const arrange = ({ root, find }: TemplateWindows) => {
        const window = root();
        const title = find('title');
        const list = find('options');
        const pagination = find('pagination');

        if (!window || !title || !list || !pagination) return;

        const placeLabel = (choice: LayoutWindow, key: string) => {
            const label = choice.children.find(child => child.element?.name === 'label');

            label?.setY(Math.floor((choice.height - label.height) / 2) + (isPressed(key) ? 1 : 0));
        };

        /** `unk_a99155`: the choices at this width, and the height they take together. */
        const renderOptions = (width: number) => {
            const heights = list.listItems.map((item, index) => {
                const label = item.children.find(child => child.element?.name === 'label');

                item.setWidth(width);

                if (label) {
                    label.setWidth(width - 32);
                    label.setHeight(Math.ceil(label.textHeight) + 4);
                }

                item.setHeight(wiredCutsceneOptionHeight(label?.height ?? 0));
                placeLabel(item, shown[index]?.key ?? '');

                return item.height;
            });

            return wiredCutsceneListHeight(heights);
        };

        window.setWidth(bounds.width);
        title.setWidth(bounds.width - 48);
        title.setHeight(Math.ceil(title.textHeight) + 6);
        list.setSpacing(WIRED_CUTSCENE_OPTION_SPACING);
        list.setY(title.y + title.height + BOTTOM_MARGIN);
        list.setWidth(bounds.width - 32);

        const paginationHeight = paged ? (pagination.height + WIRED_CUTSCENE_OPTION_SPACING) : 0;
        const available = Math.max(WIRED_CUTSCENE_OPTION_MIN_HEIGHT, bounds.maxHeight - list.y - paginationHeight - BOTTOM_MARGIN);
        let contentHeight = renderOptions(list.width);

        if (contentHeight > available) contentHeight = renderOptions(list.width - SCROLLBAR_SPACE);

        // The last page keeps the height of a full one.
        if (paged) contentHeight += (WIRED_CUTSCENE_PAGE_SIZE - count) * (WIRED_CUTSCENE_OPTION_MIN_HEIGHT + WIRED_CUTSCENE_OPTION_SPACING);

        list.setHeight(Math.min(available, contentHeight));
        window.setHeight(list.y + list.height + paginationHeight + BOTTOM_MARGIN);
        find('divider')?.setY(list.y - 10);

        if (paged) {
            const previous = find(PREVIOUS_PAGE);
            const next = find(NEXT_PAGE);

            pagination.setWidth(list.width);
            pagination.setY(list.y + list.height + WIRED_CUTSCENE_OPTION_SPACING);

            const buttonWidth = Math.min(PAGE_BUTTON_MAX_WIDTH, Math.max(0, Math.trunc((pagination.width - (find('page_number')?.width ?? 0)) / 2)));

            if (previous) {
                previous.setWidth(buttonWidth);
                placeLabel(previous, PREVIOUS_PAGE);
            }

            if (next) {
                next.setWidth(buttonWidth);
                next.setX(pagination.width - buttonWidth);
                placeLabel(next, NEXT_PAGE);
            }
        }
    };

    return (
        <Box
            pointerTransparent
            zIndex={zIndex}
            onPointerDown={onPointerDown}
            layout={{ position: 'absolute', left: bounds.x, top: 0, width: bounds.width, height: bounds.bottom, flexDirection: 'column', justifyContent: 'flex-end' }}
        >
            <TemplateWindow
                id={TEMPLATE}
                arrange={arrange}
                bindings={{
                    title: { caption: ui.title || '${wired.ui.cutscene.default_title}' },
                    options: { items: options, scrollResetKey: page },
                    option_template: { visible: false },
                    pagination: { visible: paged },
                    page_number: { caption: `${page + 1} / ${pageCount}` },
                    [PREVIOUS_PAGE]: pageButton(PREVIOUS_PAGE, page > 0, -1),
                    [`${PREVIOUS_PAGE}/choice`]: { style: variantOf(PREVIOUS_PAGE) },
                    [NEXT_PAGE]: pageButton(NEXT_PAGE, page < (pageCount - 1), 1),
                    [`${NEXT_PAGE}/choice`]: { style: variantOf(NEXT_PAGE) },
                }}
            />
        </Box>
    );
};
