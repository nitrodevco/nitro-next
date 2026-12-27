/**
 * What a chat bubble draws, in `PooledChatBubble`'s order. Shared by the live bubble (`ChatBubble`)
 * and the chat history's copy of it (`ChatHistoryEntryView`), which each wrap it in their own
 * container.
 */
import { Graphics, Sprite, Texture } from 'pixi.js';
import { Ref, useState } from 'react';

import { useChatBubbleVisual } from '#base/hooks';

type ChatBubbleVisual = ReturnType<typeof useChatBubbleVisual>;

interface ChatBubbleBodyProps {
    style: NonNullable<ChatBubbleVisual['style']>;
    layout: NonNullable<ChatBubbleVisual['layout']>;
    backgroundTexture: Texture;
    shownFaceTexture: ChatBubbleVisual['shownFaceTexture'];
    render: ChatBubbleVisual['render'];
    /** The speech visibility mark: its light tinted, its shine added over it. */
    mark?: ChatBubbleVisual['mark'];
    /** A live bubble's markup can fade the text; the history draws it opaque. */
    textAlpha?: number;
    /**
     * A live bubble's pointer moves every frame, so it is placed by this ref; without one it sits
     * where the layout puts it.
     */
    pointerRef?: Ref<Sprite | null>;
}

export const ChatBubbleBody = ({ style, layout, backgroundTexture, shownFaceTexture, render, mark, textAlpha = 1, pointerRef }: ChatBubbleBodyProps) => {
    const [ clipMask, setClipMask ] = useState<Graphics | null>(null);

    return (
        <>
            <pixiNineSliceSprite
                texture={backgroundTexture}
                leftWidth={style.nineSliceBorders.leftWidth}
                topHeight={style.nineSliceBorders.topHeight}
                rightWidth={style.nineSliceBorders.rightWidth}
                bottomHeight={style.nineSliceBorders.bottomHeight}
                width={layout.width}
                height={layout.height}
                roundPixels
                eventMode="none"
            />
            {layout.emblem && (
                <pixiSprite
                    texture={layout.emblem.texture}
                    x={layout.emblem.x}
                    y={layout.emblem.y}
                    roundPixels
                    eventMode="none"
                />
            )}
            {(layout.pointerY !== undefined) && style.pointerTexture && (pointerRef
                ? (
                        <pixiSprite
                            ref={pointerRef}
                            texture={style.pointerTexture}
                            roundPixels
                            eventMode="none"
                        />
                    )
                : (
                        // In Flash the pointer's x is `max(getPointerLeftMargin(28), min(15, ...))`,
                        // so always the left margin.
                        <pixiSprite
                            texture={style.pointerTexture}
                            x={layout.pointerMarginLeft}
                            y={layout.pointerY}
                            roundPixels
                            eventMode="none"
                        />
                    ))}
            {layout.face && shownFaceTexture && (
                <pixiSprite
                    texture={shownFaceTexture}
                    x={layout.face.x}
                    y={layout.face.y}
                    roundPixels
                    eventMode="none"
                />
            )}
            {render && (
                <pixiSprite
                    texture={render.texture}
                    x={layout.textX}
                    y={layout.textY}
                    alpha={textAlpha}
                    mask={layout.clip ? clipMask : null}
                    roundPixels
                    eventMode="none"
                />
            )}
            {mark && layout.mark && (
                <pixiContainer
                    x={layout.mark.x}
                    y={layout.mark.y}
                    eventMode="none"
                >
                    <pixiSprite
                        texture={mark.texture}
                        tint={mark.color}
                        roundPixels
                    />
                    <pixiSprite
                        texture={mark.shine}
                        blendMode="add"
                        roundPixels
                    />
                </pixiContainer>
            )}
            {layout.clip && (
                <pixiGraphics
                    ref={setClipMask}
                    x={layout.textX}
                    y={layout.textY}
                    eventMode="none"
                    draw={(graphics: Graphics) => {
                        graphics.clear();
                        graphics.rect(0, 0, layout.clip?.width ?? 0, layout.clip?.height ?? 0).fill(0xffffff);
                    }}
                />
            )}
        </>
    );
};
