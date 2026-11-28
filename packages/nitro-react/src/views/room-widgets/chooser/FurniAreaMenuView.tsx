import { Texture } from 'pixi.js';
import { useEffect, useState } from 'react';

import { FurniAreaMenuRow } from '#base/context/room';
import { useViewportSize } from '#base/hooks';
import { findTemplateChild, FloatingPopup, LayoutWindow, loadTexture, TemplateItem, TemplateWindow, TemplateWindows, useTemplate } from '#base/theme';
import { placeFurniAreaMenu } from '#base/utils';

const TEMPLATE = 'habbo-room-ui-com/furni_area_menu';
/** The layout's row, taken out of its list as the prototype of every row (`removeListItemAt(0)`). */
const ROW = 'furni_row';
const ICON = 'furni_icon';
/** `open`'s `WME_OVER`: a row under the pointer turns 4283327600 (`IWindow.color`, 0xAARRGGBB); off it, its layout's colour again. */
const ROW_HOVER_COLOR = 0xFF4E6470;

/** The scrollable list's `_ITEMLIST` (`scrollableWindow`), narrowed while its scrollbar shows. */
const innerList = (list: LayoutWindow | undefined): (LayoutWindow & { container?: LayoutWindow }) | undefined => {
    if (!list || !('list' in list)) return undefined;

    return list.list as (LayoutWindow & { container?: LayoutWindow }) | undefined;
};

/** `layout`: every row as wide as the list's scrolling part. */
const arrange = ({ root }: TemplateWindows) => {
    const inner = innerList(root());

    if (!inner) return;

    for (const row of inner.container?.children ?? []) row.setWidth(inner.width);
};

export interface FurniAreaMenuViewProps {
    rows: readonly FurniAreaMenuRow[];
    /** The cursor the menu opened at, on the room view. */
    x: number;
    y: number;
    onChoose: (row: FurniAreaMenuRow) => void;
}

/**
 * Build 116's furni area menu - `UnknownClass_2b0901` on its `furni_area_menu` template: a row per
 * furni under the right click, front-most first, each a clone of the layout's `furni_row` named
 * `<category>-<id>`, its tooltip and its `furni_name` the furni's name, and a link cursor over it
 * (`open`). A row's icon is the furni's, scaled down to fit `furni_icon` and never up, the
 * `placeholder` hidden once it is in (`unk_79340e`); until then, or with none, the placeholder shows.
 *
 * Laid out as `layout` does: at most 8 rows tall, scrolling past them, beside the cursor and inside
 * the room view (`placeFurniAreaMenu`), floating over the room as a desktop window of its own. It
 * has no click-away of its own: a press on the room closes it (`RoomCanvas`), as
 * `RoomDesktop._hideTransientSelectors` does, and a press on another window leaves it open.
 */
export const FurniAreaMenuView = ({ rows, x, y, onChoose }: FurniAreaMenuViewProps) => {
    const template = useTemplate(TEMPLATE);
    const { width: viewWidth, height: viewHeight } = useViewportSize();
    const [ hovered, setHovered ] = useState<string | undefined>(undefined);
    // Each icon once it has loaded, by its url: `unk_79340e`'s `imageReady`.
    const [ icons, setIcons ] = useState<ReadonlyMap<string, Texture>>(() => new Map());
    const urls = [ ...new Set(rows.map(row => row.iconUrl).filter((url): url is string => !!url)) ].sort().join('\n');

    useEffect(() => {
        if (!urls) return;

        let cancelled = false;

        for (const url of urls.split('\n')) {
            void loadTexture(url).then((texture) => {
                if (!texture || cancelled) return;

                setIcons(current => ((current.get(url) === texture) ? current : new Map(current).set(url, texture)));
            });
        }

        return () => {
            cancelled = true;
        };
    }, [ urls ]);

    const list = template?.elements[0];
    const row = list && findTemplateChild(list.children, ROW);

    if (!template || !list || !row) return null;

    const icon = findTemplateChild(row.children, ICON);
    const spacing = (typeof list.vars.spacing === 'number') ? list.vars.spacing : 0;
    const rect = placeFurniAreaMenu({ rowCount: rows.length, rowHeight: row.height, spacing, width: list.width, anchorX: x, anchorY: y, viewWidth, viewHeight });

    const items: TemplateItem[] = rows.map((furni) => {
        const key = `${furni.category}-${furni.id}`;
        const texture = furni.iconUrl ? icons.get(furni.iconUrl) : undefined;
        // `unk_79340e`: `zoomX = zoomY = min(1, width / bitmap.width, height / bitmap.height)`.
        const zoom = (texture && icon) ? Math.min(1, icon.width / texture.width, icon.height / texture.height) : 1;

        return {
            key,
            from: ROW,
            bindings: {
                '': {
                    tooltip: furni.name,
                    color: (hovered === key) ? ROW_HOVER_COLOR : undefined,
                    onPointerTap: () => onChoose(furni),
                    onPointerOver: () => setHovered(key),
                    onPointerOut: () => setHovered(current => ((current === key) ? undefined : current)),
                },
                furni_name: { caption: furni.name },
                [ICON]: { asset: texture ? furni.iconUrl : undefined, zoom },
                placeholder: { visible: !texture },
            },
        };
    });

    return (
        <FloatingPopup
            x={rect.x}
            y={rect.y}
            // No click-away: the room's own press closes it.
            onOutsideClick={() => undefined}
            layout={{ width: rect.width, height: rect.height }}
        >
            <TemplateWindow
                id={TEMPLATE}
                width={rect.width}
                height={rect.height}
                bindings={{ '': { items } }}
                arrange={arrange}
            />
        </FloatingPopup>
    );
};
