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

/** The height below which a layer's nine-slice pieces or pinned composite pieces overlap. */
const layerLeastHeight = (layer: BackgroundLayerConfig | undefined): number => {
    if (layer?.kind === 'nineSlice') return layer.topHeight + layer.bottomHeight;

    if (layer?.kind !== 'composite') return 0;

    return Math.max(0, ...layer.pieces.map(piece => (piece.top ?? 0) + (piece.height ?? 0) + (piece.bottom ?? 0)));
};

/**
 * A tab context's buttons are drawn in it, not beside it, where its art would lie over them and take
 * their clicks. Buttons are cut at the `_SELECTOR` part and the context, as Flash clips a window to
 * every clipping ancestor. Under them is the `_CONTENT` part, made at the layout's size and resized
 * with the context.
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
    // A content part shorter than its skin's least height is cut at its rect, not drawn taller: the
    // group editor's 1 px part shows the skin's top row (60% black), not the white of a squashed
    // nine-slice.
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
            {/* The crop is the window rect alone. */}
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
