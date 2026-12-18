import { ReactNode } from 'react';

import { Box } from '../../Box';
import { TabContent } from '../../TabContent';
import { TabContext } from '../../TabContext';
import { ThemeVariant, themeVariantOf } from '../../utils';
import { skinUnder, TemplateElement, templateSkinKey } from '../templateData';
import { TemplateRect } from '../templateLayout';
import { FILL, rectOf, skinPartRect } from './templateRects';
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
 * A tab context holds its tab buttons (`TabContextController`'s selector): drawn in it, which
 * crops them - not beside it, where its art would lie over them and take their clicks. Under them
 * is its window layout's `_CONTENT` part (a `tab_content`), made at the layout's size and resized
 * with the context, so it keeps its insets from the edges it stretches to.
 */
export const tabContextViewOf = ({ element, context, rect, flow, ownAlpha, children }: TabContextViewInput): ReactNode => {
    const layoutSkin = context.skins?.[templateSkinKey(element.tag, element.style)];
    const skin = layoutSkin && skinUnder(layoutSkin, element.style);
    const content = skin?.elements.find(part => part.tags?.includes('_CONTENT'));
    const contentRect = (skin && content) ? skinPartRect(content, skin, rect) : undefined;
    const contentVariant = content?.style ?? element.style ?? '0';
    // A content part squeezed under its skin's least height (the collectibles hub's, 2 of the
    // style 3 skin's 15) is cut at its rect, as a window clips what it draws - not drawn taller.
    // A nine-slice skin's least height is its top and bottom pieces (style 0's border_white: 6 +
    // 6), as Flash's layout drawer keeps those at their size: the group editor's 1 px content
    // part shows the skin's top row, 60% black over what lies under (official #48463d), not the
    // white a nine-slice squashed to 1 px samples.
    const contentConfig = themeVariantOf<ThemeVariant>('tabContent', contentVariant);
    const contentLayer = contentConfig?.layer;
    const contentMinHeight = Number(contentConfig?.layout?.minHeight) || ((contentLayer?.kind === 'nineSlice') ? (contentLayer.topHeight + contentLayer.bottomHeight) : 0);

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
            <TabContext
                variant={element.style ?? '0'}
                layout={FILL}
            >
                {children}
            </TabContext>
        </Box>
    );
};
