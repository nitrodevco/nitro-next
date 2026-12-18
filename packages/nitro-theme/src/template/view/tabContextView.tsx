import { ReactNode } from 'react';

import { Box } from '../../Box';
import type { BackgroundLayerConfig } from '../../layer';
import { TabContent } from '../../TabContent';
import { TabContext } from '../../TabContext';
import { ThemeVariant, themeVariantOf } from '../../utils';
import { skinUnder, TemplateElement, templateSkinKey } from '../templateData';
import { TemplateRect } from '../templateLayout';
import { rectOf, skinPartRect } from './templateRects';
import { Flow, TemplateViewContext } from './templateViewContext';

interface TabContextViewInput {
    element: TemplateElement;
    context: TemplateViewContext;
    rect: TemplateRect;
    flow?: Flow;
    ownAlpha: number;
    children: ReactNode;
}

/**
 * How short a layer can be drawn before its pieces overlap: a nine-slice's top and bottom, the
 * furthest a composite's pinned pieces reach (`tab_content_3`'s 15 high top).
 */
const layerLeastHeight = (layer: BackgroundLayerConfig | undefined): number => {
    if (layer?.kind === 'nineSlice') return layer.topHeight + layer.bottomHeight;

    if (layer?.kind !== 'composite') return 0;

    return Math.max(0, ...layer.pieces.map(piece => (piece.top ?? 0) + (piece.height ?? 0) + (piece.bottom ?? 0)));
};

/**
 * A tab context holds its tab buttons (`TabContextController`'s selector): drawn in it - not beside
 * it, where its art would lie over them and take their clicks. Flash clips a window to every
 * clipping window above it (`WindowRenderer`, and clipping is on unless a layout turns it off), so a
 * button is cut at its window layout's `_SELECTOR` part, where the context places it, and at the
 * context: style 0's 22 high buttons at the 21 its selector keeps, the avatar editor's 46 at the 32
 * of style 3's. Under them is the `_CONTENT` part (a `tab_content`), made at the layout's size and
 * resized with the context, so it keeps its insets from the edges it stretches to.
 */
export const tabContextViewOf = ({ element, context, rect, flow, ownAlpha, children }: TabContextViewInput): ReactNode => {
    const layoutSkin = context.skins?.[templateSkinKey(element.tag, element.style)];
    const skin = layoutSkin && skinUnder(layoutSkin, element.style);
    const content = skin?.elements.find(part => part.tags?.includes('_CONTENT'));
    const contentRect = (skin && content) ? skinPartRect(content, skin, rect) : undefined;
    const contentVariant = content?.style ?? element.style ?? '0';
    const selector = skin?.elements.find(part => part.tags?.includes('_SELECTOR'));
    const selectorRect = (skin && selector) ? skinPartRect(selector, skin, rect) : { x: 0, y: 0, width: rect.width, height: rect.height };
    const cropX = Math.max(selectorRect.x, 0);
    const cropY = Math.max(selectorRect.y, 0);
    const cropWidth = Math.max(0, Math.min(selectorRect.x + selectorRect.width, rect.width) - cropX);
    const cropHeight = Math.max(0, Math.min(selectorRect.y + selectorRect.height, rect.height) - cropY);
    // A content part squeezed under its skin's least height (the collectibles hub's, 2 of the
    // style 3 skin's 15) is cut at its rect, as a window clips what it draws - not drawn taller.
    // A nine-slice skin's least height is its top and bottom pieces (style 0's border_white: 6 +
    // 6), as Flash's layout drawer keeps those at their size: the group editor's 1 px content
    // part shows the skin's top row, 60% black over what lies under (official #48463d), not the
    // white a nine-slice squashed to 1 px samples.
    const contentConfig = themeVariantOf<ThemeVariant>('tabContent', contentVariant);
    const contentLayer = contentConfig?.layer;
    const contentMinHeight = Number(contentConfig?.layout?.minHeight) || layerLeastHeight(contentLayer);

    return (
        <Box
            pointerTransparent
            layout={rectOf(rect, flow)}
            alpha={ownAlpha}
        >
            {content && contentRect && (contentRect.width > 0) && (contentRect.height > 0) && (
                (contentRect.height < contentMinHeight)
                    ? (
                            <Box
                                pointerTransparent
                                layout={{ position: 'absolute', left: contentRect.x, top: contentRect.y, width: contentRect.width, height: contentRect.height, overflow: 'hidden' }}
                            >
                                <TabContent
                                    variant={contentVariant}
                                    layout={{ position: 'absolute', left: 0, top: 0, width: contentRect.width, height: contentMinHeight, marginTop: 0, padding: 0 }}
                                />
                            </Box>
                        )
                    : (
                            <TabContent
                                variant={contentVariant}
                                layout={{ position: 'absolute', left: contentRect.x, top: contentRect.y, width: contentRect.width, height: contentRect.height, marginTop: 0, padding: 0 }}
                            />
                        )
            )}
            {/* The crop is the window rect alone: none of the theme's own size limits or padding. */}
            <TabContext
                variant={element.style ?? '0'}
                layout={{ position: 'absolute', left: cropX, top: cropY, width: cropWidth, height: cropHeight, minWidth: 0, minHeight: 0, maxWidth: cropWidth, maxHeight: cropHeight, padding: 0 }}
            >
                <Box
                    pointerTransparent
                    layout={{ position: 'absolute', left: -cropX, top: -cropY, width: rect.width, height: rect.height }}
                >
                    {children}
                </Box>
            </TabContext>
        </Box>
    );
};
