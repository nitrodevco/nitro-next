/**
 * The message editor's chat preview: a bubble of the chat style, centred in the preview area and
 * scaled down (never up) to fit its width; the area grows for a taller bubble.
 *
 * It never shows a name, as Flash hides the name of any item whose user id is below 0 and the
 * preview's is -1. The bubble is white, with no face, only the style's own icon.
 */
import { Box } from '#base/theme';

import { WiredChatMessagePreviewState } from './useWiredChatMessagePreview';

/** `PooledChatBubble`'s pointer margin when the style names none. */
const POINTER_MARGIN_LEFT = 28;

/** The bubble itself, centred in an area `areaWidth` x `fit.areaHeight`. */
export const WiredChatMessagePreview = ({ preview, areaWidth }: { preview: WiredChatMessagePreviewState; areaWidth: number }) => {
    const { style, content, render, faceTexture, background, bubble, fit } = preview;

    if (!style || !bubble || !background) return null;

    const width = Math.max(1, Math.trunc(bubble.bubbleWidth * fit.scale));
    const height = Math.max(1, Math.trunc(bubble.bubbleHeight * fit.scale));

    // Centred on whole pixels.
    const x = Math.trunc((areaWidth - width) / 2);
    const y = Math.trunc((fit.areaHeight - height) / 2);

    return (
        <Box layout={{ position: 'absolute', left: 0, top: 0, width: areaWidth, height: fit.areaHeight }}>
            <pixiContainer
                x={x}
                y={y}
                scale={fit.scale}
                eventMode="none"
            >
                <pixiNineSliceSprite
                    texture={background}
                    leftWidth={style.nineSliceBorders.leftWidth}
                    topHeight={style.nineSliceBorders.topHeight}
                    rightWidth={style.nineSliceBorders.rightWidth}
                    bottomHeight={style.nineSliceBorders.bottomHeight}
                    width={bubble.width}
                    height={bubble.height}
                    roundPixels
                />
                {bubble.emblem && (
                    <pixiSprite
                        texture={bubble.emblem.texture}
                        x={bubble.emblem.x}
                        y={bubble.emblem.y}
                        roundPixels
                    />
                )}
                {(bubble.pointerY !== undefined) && style.pointerTexture && (
                    <pixiSprite
                        texture={style.pointerTexture}
                        x={style.getPointerLeftMargin(POINTER_MARGIN_LEFT)}
                        y={bubble.pointerY}
                        roundPixels
                    />
                )}
                {bubble.face && faceTexture && (
                    <pixiSprite
                        texture={faceTexture}
                        x={bubble.face.x}
                        y={bubble.face.y}
                        roundPixels
                    />
                )}
                {render && (
                    <pixiSprite
                        texture={render.texture}
                        x={bubble.textX}
                        y={bubble.textY}
                        alpha={content?.alpha ?? 1}
                        roundPixels
                    />
                )}
            </pixiContainer>
        </Box>
    );
};
