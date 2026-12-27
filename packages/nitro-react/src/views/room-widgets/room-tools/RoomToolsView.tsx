/**
 * The room tools column in the bottom-left corner (`RoomToolsToolbarCtrl`, layout
 * `room_tools_toolbar`): the zoom row, the room actions the widget passes, the visit-history arrows,
 * and the strip down its left side that folds it away.
 *
 * The zoom text is `room.zoom.text` with the level, or the bare level while the active language
 * lacks that text.
 *
 * Not ported: the room mouse block rect (`setMouseEventsDisabledRect`), and clearing the collapse
 * timer on a click, which the info card's widget owns.
 */
import { ReactNode } from 'react';

import { useRawTranslation } from '#base/context/system';
import { easeOutCubic, useTween } from '#base/hooks';
import { Box, getLayoutListItems, TemplateBinding, TemplateBindings, TemplateWindow, TemplateWindows } from '#base/theme';

import { ROOM_TOOLS_BOTTOM, ROOM_TOOLS_SIDE_BAR_WIDTH, ROOM_TOOLS_X } from './roomToolsGeometry';

/** One row of the tool column, by its layout name. */
export interface RoomToolsButton {
    /** The row's name in `room_tools_toolbar` (`button_settings`, `button_like`, `button_share`...). */
    key: string;
    disabled?: boolean;
    onPress: () => void;
}

export interface RoomToolsViewProps {
    buttons: RoomToolsButton[];
    /** The zoom row's readout - `room.zoom.text` with the level in it. */
    zoomLevel: number;
    canZoomIn: boolean;
    canZoomOut: boolean;
    onZoomIn: () => void;
    onZoomOut: () => void;
    canGoBack: boolean;
    canGoForward: boolean;
    /** The list button is dead until somewhere other than here has been visited. */
    canOpenHistory: boolean;
    onGoBack: () => void;
    onGoForward: () => void;
    onToggleHistory: () => void;
    collapsed: boolean;
    onToggleCollapsed: () => void;
    /** The history list, drawn above the column when it is open. */
    history?: ReactNode;
}

const TOOLBAR_TEMPLATE = 'habbo-room-ui-com/room_tools_toolbar_xml';

const ZOOM_TEXT_KEY = 'room.zoom.text';

/** The rows `setElementVisible` shows or hides; the widget's are shown. */
const ROW_NAMES = [ 'button_achievements', 'button_settings', 'button_chat_history', 'button_like', 'button_camera', 'button_share' ];

/** `window_bg`'s width in the layout. */
const WINDOW_BG_WIDTH = 164;
/** `window_bg`'s x when collapsed, which leaves only the side bar showing. */
const COLLAPSED_OFFSET_X = ROOM_TOOLS_SIDE_BAR_WIDTH - WINDOW_BG_WIDTH - 1;
/** `window_bg`'s x when open. */
const EXPAND_TARGET_X = 1;
const ANIMATION_DURATION_MS = 140;

export const RoomToolsView = ({
    buttons,
    zoomLevel,
    canZoomIn,
    canZoomOut,
    onZoomIn,
    onZoomOut,
    canGoBack,
    canGoForward,
    canOpenHistory,
    onGoBack,
    onGoForward,
    onToggleHistory,
    collapsed,
    onToggleCollapsed,
    history,
}: RoomToolsViewProps) => {
    const offsetX = useTween(collapsed ? COLLAPSED_OFFSET_X : 0, ANIMATION_DURATION_MS, easeOutCubic);
    // `window_bg` stays drawn while the column is still sliding shut.
    const sliding = offsetX !== (collapsed ? COLLAPSED_OFFSET_X : 0);

    const { raw } = useRawTranslation();
    const zoomText = raw(ZOOM_TEXT_KEY, '');
    const zoomLevelText = String(zoomLevel);

    const rows: TemplateBindings = {};

    for (const name of ROW_NAMES) {
        const button = buttons.find(each => each.key === name);
        const binding: TemplateBinding = button ? { visible: true, disabled: button.disabled, onPointerTap: button.onPress } : { visible: false };

        rows[name] = binding;
    }

    const arrange = ({ root, find }: TemplateWindows) => {
        const window = root();
        const list = find('itemlist_buttons');
        const background = find('window_bg');
        const collapseBar = find('side_bar_collapse');
        const expandBar = find('side_bar_expand');

        if (!window || !list || !background || !collapseBar || !expandBar) return;

        background.setX(EXPAND_TARGET_X + offsetX);

        const height = getLayoutListItems(list).reduce((total, item) => (item.visible ? (total + item.height) : total), 0);

        collapseBar.setHeight(height);
        collapseBar.setX(0);
        expandBar.setHeight(height);
        expandBar.setX(0);
        expandBar.setY(0);
        background.setHeight(height);
        list.setHeight(height);
        window.setHeight(height);
        find('button_collapse')?.setHeight(height);
        find('button_expand')?.setHeight(height);

        for (const name of [ 'arrow_collapse', 'arrow_expand' ]) {
            const arrow = find(name);

            if (arrow) arrow.setY((height * 0.5) - (arrow.height * 0.5));
        }
    };

    return (
        <Box
            pointerTransparent
            layout={{ position: 'absolute', left: ROOM_TOOLS_X, bottom: ROOM_TOOLS_BOTTOM, flexDirection: 'column', alignItems: 'flex-end' }}
        >
            {/* Above the column, right edges aligned. */}
            {history}
            <TemplateWindow
                id={TOOLBAR_TEMPLATE}
                parameters={{ [ZOOM_TEXT_KEY]: { zoom_level: zoomLevelText } }}
                bindings={{
                    window_bg: { visible: !collapsed || sliding },
                    side_bar_collapse: { visible: !collapsed },
                    side_bar_expand: { visible: collapsed },
                    button_collapse: { onPointerTap: onToggleCollapsed },
                    button_expand: { onPointerTap: onToggleCollapsed },
                    zoom_text: { caption: (zoomText && (zoomText !== ZOOM_TEXT_KEY)) ? `\${${ZOOM_TEXT_KEY}}` : zoomLevelText },
                    zoom_in_btn: { disabled: !canZoomIn, onPointerTap: onZoomIn },
                    zoom_out_btn: { disabled: !canZoomOut, onPointerTap: onZoomOut },
                    ...rows,
                    button_history_back: { disabled: !canGoBack, onPointerTap: onGoBack },
                    button_history: { disabled: !canOpenHistory, onPointerTap: onToggleHistory },
                    button_history_forward: { disabled: !canGoForward, onPointerTap: onGoForward },
                }}
                arrange={arrange}
            />
        </Box>
    );
};
