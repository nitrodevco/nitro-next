import { FederatedPointerEvent, Rectangle, Sprite as PixiSprite, Texture } from 'pixi.js';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';

import { BoxLayout } from '../Box';
import { useLayoutSize } from '../hooks/useLayoutEvent';
import { destroyOwnedTexture } from '../utils/destroyOwnedTexture';
import { insetStretchAxes } from '../utils/layoutInsetStretch';
import { flashLinkText, FlashTextCanvas, flashTextLinkAtPoint } from './flash-text';
import { placeOnWholePixels } from './placeOnWholePixels';

export interface FlashTextProps {
    /** The rasterised text - see `useFlashTextCanvas`. */
    rendered: FlashTextCanvas;
    layout?: BoxLayout;
    visible?: boolean;
    alpha?: number;
    /** A pixel nudge on top of the layout position (a dynamic style's `offsetX`/`offsetY`). */
    x?: number;
    y?: number;
    /**
     * Crops the bitmap to this size from its top-left - a Flash `auto_size="none"` field, which
     * `TextController.refreshTextImage` forces to its window's box, so text past the box is cut
     * off rather than drawn over its neighbours. The field's own left/top edge is kept, which is
     * where Flash anchors a line too wide for its field whatever its alignment.
     */
    clipWidth?: number;
    clipHeight?: number;
    /**
     * Which part of a line too wide for `clipWidth` stays: a centred or right-aligned field wider than
     * its window is drawn at `width / 2 - field / 2` or `width - field` (`TextSkinRenderer.draw`), so
     * its middle or its right end shows. The left end otherwise.
     */
    clipAlign?: 'left' | 'center' | 'right';
    /**
     * Clip at the box `layout` resolves to on an axis `clipWidth` / `clipHeight` leave open - a
     * text that spans its parent (`'100%'`, or two insets) - read back once Yoga has sized it.
     */
    clip?: boolean;
    /**
     * A markup text's link was clicked: the `href` of the `<a>` whose glyphs the click landed on,
     * with Flash's `event:` prefix taken off (`TextEvent.text`, which `HTMLTextController` hands
     * on as its `WindowLinkEvent.link`). A click anywhere else on the text is not taken, and the
     * pointer turns into a hand only over a link.
     */
    onLink?: (link: string) => void;
}

/**
 * Flash-exact text as one sprite. The bitmap is shown 1:1 with nearest-neighbour sampling at whole
 * pixels (`placeOnWholePixels`): the rasterizer already grid-fitted every glyph to whole pixels, and
 * any resampling would undo it.
 */
export const FlashText = ({ rendered, layout, visible, alpha, x, y, clipWidth: ownClipWidth, clipHeight: ownClipHeight, clipAlign = 'left', clip = false, onLink }: FlashTextProps) => {
    const [ node, setNode ] = useState<PixiSprite | null>(null);
    const attach = useCallback((sprite: PixiSprite | null) => {
        if (sprite) placeOnWholePixels(sprite);

        setNode(sprite);
    }, []);
    const measured = useLayoutSize(node);
    // A box the layout sizes (not a number, not left to the texture) is known only after layout.
    const laidOut = (size: BoxLayout['width']) => clip && size !== undefined && typeof size !== 'number';
    const clipWidth = ownClipWidth ?? ((laidOut(layout?.width) || insetStretchAxes(layout).x) && measured.width > 0 ? measured.width : undefined);
    const clipHeight = ownClipHeight ?? ((laidOut(layout?.height) || insetStretchAxes(layout).y) && measured.height > 0 ? measured.height : undefined);
    const texture = useMemo(() => {
        // Owned here and destroyed on change - kept out of Pixi's global `Cache`, which would
        // otherwise hold every label's canvas until that destroy.
        const created = Texture.from(rendered.canvas, true);

        const width = Math.max(1, Math.min(created.width, Math.floor(clipWidth ?? created.width)));
        const height = Math.max(1, Math.min(created.height, Math.floor(clipHeight ?? created.height)));

        if (width === created.width && height === created.height) return created;

        // A frame over the same source: cropping costs no copy, and `destroy(true)` still frees it.
        const left = (clipAlign === 'center') ? Math.ceil((created.width - width) / 2) : (clipAlign === 'right') ? (created.width - width) : 0;

        return new Texture({ source: created.source, frame: new Rectangle(left, 0, width, height) });
    }, [ rendered, clipWidth, clipHeight, clipAlign ]);

    useEffect(() => () => destroyOwnedTexture(texture), [ texture ]);

    /*
     * `@pixi/layout` places a sprite in its box (`objectPosition`) only when Yoga hands the box a new
     * layout, and a box the caller sized stays as it is when the text in it changes: a right-aligned
     * or centred field kept the offset of the bitmap it showed before (a table cell reused for
     * another value). The library does this itself for a Pixi text's `text`, not for a texture.
     */
    useLayoutEffect(() => {
        node?.layout?.forceUpdate();
    }, [ node, texture ]);

    const stretchAxes = insetStretchAxes(layout);
    const linked = !!onLink && !!rendered.links?.length;
    const linkAt = (event: FederatedPointerEvent) => {
        const point = event.getLocalPosition(event.currentTarget);

        // A cropped field shows its bitmap from `frame.x` on.
        return flashTextLinkAtPoint(rendered, point.x + texture.frame.x, point.y);
    };
    const onLinkTap = (event: FederatedPointerEvent) => {
        const href = linkAt(event);

        if (href === undefined) return;

        event.stopPropagation();
        onLink?.(flashLinkText(href));
    };
    const onLinkHover = (event: FederatedPointerEvent) => {
        event.currentTarget.cursor = (linkAt(event) === undefined) ? 'default' : 'pointer';
    };
    const sprite = (spriteLayout: BoxLayout | undefined, nudge: boolean) => (
        <pixiSprite
            ref={attach}
            texture={texture}
            visible={visible}
            alpha={alpha}
            // Only a field with links takes the pointer; any other lets it through to what it labels.
            eventMode={linked ? 'static' : 'none'}
            onPointerTap={linked ? onLinkTap : undefined}
            onPointerMove={linked ? onLinkHover : undefined}
            x={nudge ? x : undefined}
            y={nudge ? y : undefined}
            roundPixels
            layout={{
                width: texture.width,
                height: texture.height,
                objectFit: 'none',
                flexShrink: 0,
                ...spriteLayout,
            }}
        />
    );

    // A leaf sprite won't span between insets (it keeps its intrinsic size) - a container host
    // does the spanning, the text fills it and aligns itself via its objectPosition.
    if (stretchAxes.x || stretchAxes.y) {
        return (
            <pixiContainer
                eventMode={linked ? 'passive' : 'none'}
                x={x}
                y={y}
                layout={layout}
            >
                {sprite({ objectPosition: layout?.objectPosition, width: stretchAxes.x ? '100%' : undefined, height: stretchAxes.y ? '100%' : undefined }, false)}
            </pixiContainer>
        );
    }

    return sprite(layout, true);
};

FlashText.displayName = 'FlashText';
