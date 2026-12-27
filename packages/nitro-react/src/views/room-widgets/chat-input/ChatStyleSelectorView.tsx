import { GetAssetManager } from '@nitrodevco/nitro-renderer';
import { CHAT_FONT_SIZE_LABELS } from '@nitrodevco/nitro-theme/chat';
import { useState } from 'react';

import { IChatStyle } from '#base/chat';
import { FloatingPopup, GlobalRect, TemplateItem, TemplateWindow, TemplateWindows, useTemplate } from '#base/theme';

/**
 * The chat style menu (`ChatStyleGridView`, `styleselector_menu_new_xml`): the pickable styles, last
 * first, in a grid, and the font sizes under it. A pick leaves the menu open; a click anywhere else
 * closes it.
 *
 * It floats over the room as a desktop window, at the selector's x with its bottom 55 above the
 * selector's. A font size title too long for the layout widens the menu, so it does not run under
 * the sizes.
 */
const LIBRARY = 'habbo-room-ui-com';

const MIN_COLUMNS = 4;
const MAX_COLUMNS = 6;
const GRID_SPACING = 1;
/** The menu's bottom sits this far above the selector's. */
const MENU_ABOVE_SELECTOR = 55;
/** The least gap between the font size title and its list. */
const FONT_SIZE_TITLE_GAP = 8;
/** `background_color` under the pointer. */
const BACKGROUND_HOVER = 0xd0d0d0;
const BACKGROUND = 0xffffff;
const FONT_SIZE_LABEL_SELECTED = 0x333333;
const FONT_SIZE_LABEL = 0x999999;

export interface ChatStyleSelectorViewProps {
    /** The `styles` button on screen: the menu floats over the room, its bottom 55 above the button's. */
    anchor: GlobalRect;
    styles: IChatStyle[];
    /** The style picked in this session, or none: Flash highlights nothing until a pick. */
    selectedStyleId: number;
    onSelect: (styleId: number) => void;
    /** 0-4, the highlighted `font_size_list` entry. */
    fontSizeMode: number;
    onSelectFontSize: (mode: number) => void;
    onClose: () => void;
}

/** A style's selector preview, registered under a name of its own for the template's bitmap to show. */
const previewAsset = (style: IChatStyle): string | undefined => {
    const texture = style.selectorPreviewTexture;

    if (!texture) return undefined;

    const name = `chat_style_preview_${style.id}_${texture.uid}`;

    if (GetAssetManager().getTexture(name) !== texture) GetAssetManager().setTexture(name, texture);

    return name;
};

export const ChatStyleSelectorView = ({ anchor, styles, selectedStyleId, onSelect, fontSizeMode, onSelectFontSize, onClose }: ChatStyleSelectorViewProps) => {
    const menu = useTemplate(`${LIBRARY}/styleselector_menu_new_xml`);
    const entry = useTemplate(`${LIBRARY}/chatinput_chatstyle_template_xml`);
    const fontSize = useTemplate(`${LIBRARY}/chatinput_chatfontsize_template_xml`);
    const [ hovered, setHovered ] = useState<string | undefined>(undefined);

    if (!menu || !entry || !fontSize) return null;

    const hover = (key: string) => ({
        onPointerOver: () => setHovered(key),
        onPointerOut: () => setHovered(current => ((current === key) ? undefined : current)),
    });

    const columns = Math.trunc(Math.min(Math.max((styles.length / 6) + 1, MIN_COLUMNS), MAX_COLUMNS));
    const gridWidth = ((columns - 1) * (entry.width + GRID_SPACING)) + entry.width;
    const rows = Math.max(1, Math.ceil(styles.length / columns));
    // The grid grows the menu by as much as its rows outgrow the layout's grid.
    const grid = menu.elements[0]?.children.find(child => child.name === 'itemgrid');
    const gridHeight = (rows * (entry.height + GRID_SPACING)) - GRID_SPACING;
    const menuHeight = menu.height + (gridHeight - (grid?.height ?? gridHeight));
    const menuWidth = menu.width + (gridWidth - (grid?.width ?? gridWidth));

    const styleItems: TemplateItem[] = [ ...styles ].reverse().map((style) => {
        const key = `style_${style.id}`;

        return {
            key,
            from: entry,
            bindings: {
                '': { onPointerTap: () => onSelect(style.id), ...hover(key) },
                background_color: { visible: style.id === selectedStyleId, color: (hovered === key) ? BACKGROUND_HOVER : BACKGROUND },
                bubble_preview: { asset: previewAsset(style) },
            },
            arrange: ({ root, find }: TemplateWindows) => {
                const region = root();
                const preview = find('bubble_preview');

                if (region && preview) {
                    preview.setX(Math.trunc((region.width - preview.width) / 2));
                    preview.setY(Math.trunc((region.height - preview.height) / 2));
                }
            },
        };
    });

    const fontSizeItems: TemplateItem[] = CHAT_FONT_SIZE_LABELS.map((label, mode) => {
        const key = `font_size_${mode}`;
        const selected = mode === fontSizeMode;

        return {
            key,
            from: fontSize,
            bindings: {
                '': { onPointerTap: () => onSelectFontSize(mode), ...hover(key) },
                background_color: { visible: selected, color: (hovered === key) ? BACKGROUND_HOVER : BACKGROUND },
                label: { caption: label, setCaptionAfterBuild: true, color: selected ? FONT_SIZE_LABEL_SELECTED : FONT_SIZE_LABEL },
            },
        };
    });

    return (
        <FloatingPopup
            x={Math.round(anchor.x)}
            y={Math.round(anchor.y + anchor.height) - MENU_ABOVE_SELECTOR - menuHeight}
            onOutsideClick={onClose}
            layout={{ width: menuWidth, height: menuHeight }}
        >
            <TemplateWindow
                id={`${LIBRARY}/styleselector_menu_new_xml`}
                bindings={{
                    itemgrid: { items: styleItems },
                    font_size_list: { items: fontSizeItems },
                }}
                arrange={({ find, root }) => {
                    const grid = find('itemgrid');

                    grid?.setWidth(gridWidth);

                    // Widens the menu by what the title overlaps the sizes, and centres the grid
                    // again.
                    const menuWindow = root();
                    const title = find('font_size_title');
                    const list = find('font_size_list');

                    if (!menuWindow || !title || !list || !grid) return;

                    const overlap = (title.x + title.width + FONT_SIZE_TITLE_GAP) - list.x;

                    if (overlap <= 0) return;

                    menuWindow.setWidth(menuWindow.width + overlap);
                    grid.setX(Math.floor((menuWindow.width - grid.width) / 2));
                }}
            />
        </FloatingPopup>
    );
};
