import { Texture } from 'pixi.js';
import { useEffect, useRef, useState } from 'react';

import { ChooserHighlight, FurniAreaMenuIcon, FurniAreaMenuRow } from '#base/context/room';
import { useTranslation } from '#base/context/system';
import { useViewportSize } from '#base/hooks';
import { findTemplateChild, FloatingPopup, LayoutWindow, loadTexture, TemplateBinding, TemplateItem, TemplateWindow, TemplateWindows, useLatest, useTemplate } from '#base/theme';
import { placeFurniAreaMenu } from '#base/utils';

import { FurniAreaMenuFace, FurniAreaMenuObjectImage } from './FurniAreaMenuIcons';

const TEMPLATE = 'habbo-room-ui-com/furni_area_menu';
/** The layout's row, taken out of its list as the prototype of every row (`removeListItemAt(0)`). */
const ROW = 'furni_row';
const ICON = 'furni_icon';
/** `unk_2b6b64`: the hovered row turns 4283327600 (`IWindow.color`, 0xAARRGGBB); `_disposed3` gives it its layout's colour again. */
const ROW_HOVER_COLOR = 0xFF4E6470;

/** What a unit's icon draws, so a row whose icon changes waits for the new one before its placeholder hides. */
const unitIconKey = (icon: Exclude<FurniAreaMenuIcon, { kind: 'furni' }>): string => ((icon.kind === 'face') ? `face|${icon.figure}` : `object|${icon.objectType}|${icon.figure}`);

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
    /** Build 135: the row whose object the room tints, while the menu holds the highlight. */
    highlight: ChooserHighlight | undefined;
    /** Build 135's `unk_2b6b64` / `_disposed3`: the row under the pointer, `null` once the menu lets it go. */
    onHover: (row: FurniAreaMenuRow | null) => void;
}

/**
 * The furni area menu - `UnknownClass_2b0901` on its `furni_area_menu` template: a row per object
 * under the right click, front-most first - the furni, and since build 128 the users, pets and bots -
 * each a clone of the layout's `furni_row` named `<category>-<id>`, its tooltip and its
 * `furni_name` the object's name, and a link cursor over it (`open`). A blocked user's row reads
 * `infostand.blocked_user` instead, and has no icon.
 *
 * A row's icon (`unk_79340e`): a furni's icon, scaled down to fit `furni_icon` and never up; a
 * user's or a bot's face; a pet's room object image, fitted as a furni icon is
 * (`FurniAreaMenuIcons`). The `placeholder` hides once the icon is in; until then, or with none,
 * it shows.
 *
 * Laid out as `layout` does: at most 8 rows tall, scrolling past them, beside the cursor and inside
 * the room view (`placeFurniAreaMenu`), floating over the room as a desktop window of its own. It
 * has no click-away of its own: a press on the room closes it (`RoomCanvas`), as
 * `RoomDesktop._hideTransientSelectors` does, and a press on another window leaves it open.
 *
 * The hovered row is the one that holds the room's highlight (build 135): the pointer over a row
 * or moving on it takes it (`unk_2b6b64`), and leaving that row, its click and the list's scroll let
 * it go (`_disposed3`), as does another chooser's row taking it over.
 */
export const FurniAreaMenuView = ({ rows, x, y, onChoose, highlight, onHover }: FurniAreaMenuViewProps) => {
    const t = useTranslation();
    const template = useTemplate(TEMPLATE);
    const { width: viewWidth, height: viewHeight } = useViewportSize();
    const hovered = highlight && `${highlight.category}-${highlight.id}`;
    const hoveredRef = useLatest(hovered);
    // A row's `WME_OUT` waiting to learn whether the pointer only went onto a window of the same row.
    const pendingOut = useRef<string | undefined>(undefined);
    // Each icon once it has loaded, by its url: `unk_79340e`'s `imageReady`.
    const [ icons, setIcons ] = useState<ReadonlyMap<string, Texture>>(() => new Map());
    // The unit rows whose face or room object image is in, by row and image (`unitIconKey`).
    const [ shownUnitIcons, setShownUnitIcons ] = useState<ReadonlySet<string>>(() => new Set());
    const urls = [ ...new Set(rows.map(row => ((row.icon?.kind === 'furni') ? row.icon.url : undefined)).filter((url): url is string => !!url)) ].sort().join('\n');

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

    const iconWidth = icon?.width ?? 0;
    const iconHeight = icon?.height ?? 0;

    const items: TemplateItem[] = rows.map((entry) => {
        const key = `${entry.category}-${entry.id}`;
        // `open`: a blocked user is named so, wherever the row shows the name.
        const label = entry.blocked ? t('infostand.blocked_user', 'Blocked user') : entry.name;
        const rowIcon = entry.icon;
        let iconBinding: TemplateBinding | undefined;
        let iconShown = false;

        if (rowIcon?.kind === 'furni') {
            const texture = icons.get(rowIcon.url);

            // `unk_79340e`: `zoomX = zoomY = min(1, width / bitmap.width, height / bitmap.height)`.
            iconBinding = { asset: texture ? rowIcon.url : undefined, zoom: texture ? Math.min(1, iconWidth / texture.width, iconHeight / texture.height) : 1 };
            iconShown = !!texture;
        } else if (rowIcon) {
            const shownKey = `${key}|${unitIconKey(rowIcon)}`;
            const onShown = () => setShownUnitIcons(current => (current.has(shownKey) ? current : new Set(current).add(shownKey)));

            iconBinding = {
                children: (rowIcon.kind === 'face')
                    ? (
                            <FurniAreaMenuFace
                                figure={rowIcon.figure}
                                width={iconWidth}
                                height={iconHeight}
                                onShown={onShown}
                            />
                        )
                    : (
                            <FurniAreaMenuObjectImage
                                objectType={rowIcon.objectType}
                                figure={rowIcon.figure}
                                width={iconWidth}
                                height={iconHeight}
                                onShown={onShown}
                            />
                        ),
            };
            iconShown = shownUnitIcons.has(shownKey);
        }

        return {
            key,
            from: ROW,
            bindings: {
                '': {
                    tooltip: label,
                    color: (hovered === key) ? ROW_HOVER_COLOR : undefined,
                    // `open`'s `WME_CLICK`: the hover goes before the row is chosen.
                    onPointerTap: () => {
                        onHover(null);
                        onChoose(entry);
                    },
                    // `WME_OVER` and `WME_MOVE` -> `unk_2b6b64`.
                    onPointerOver: () => {
                        pendingOut.current = undefined;
                        onHover(entry);
                    },
                    onPointerMove: () => {
                        pendingOut.current = undefined;
                        onHover(entry);
                    },
                    // `WME_OUT` of the hovered row -> `_disposed3`. Pixi's out comes before the over of
                    // where the pointer went, which reaches the row when that is one of its own windows.
                    onPointerOut: () => {
                        if (hoveredRef.current !== key) return;

                        pendingOut.current = key;

                        queueMicrotask(() => {
                            if (pendingOut.current !== key) return;

                            pendingOut.current = undefined;

                            if (hoveredRef.current === key) onHover(null);
                        });
                    },
                },
                furni_name: { caption: label },
                ...(iconBinding && { [ICON]: iconBinding }),
                placeholder: { visible: !iconShown },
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
                // `scrollableWindow`'s `WE_SCROLL` -> `_disposed3`.
                bindings={{ '': { items, onScroll: () => onHover(null) } }}
                arrange={arrange}
            />
        </FloatingPopup>
    );
};
