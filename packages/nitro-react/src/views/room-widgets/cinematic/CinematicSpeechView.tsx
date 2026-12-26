/**
 * A speech's card - build 140's `UnknownClass_b4aa8d`, from its `cinematic_speech` template: the
 * speaker's name on a plate, their head (or the pet or furni) and the line beside it in a card whose
 * pointer is on the speaker's side, and "Next" once the line may be clicked on. `CinematicSpeech`
 * says what shows and places the card every frame.
 */
import { RoomGeometryScaleType, Vector3d } from '@nitrodevco/nitro-api';
import { PetFigureData, renderPetFigureTexture } from '@nitrodevco/nitro-renderer';
import { Container as PixiContainer, Graphics, Texture } from 'pixi.js';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import type { CinematicCamera } from '#base/cinematic/CinematicCamera';
import type { CinematicSpeech, CinematicSpeechView as CinematicSpeechState } from '#base/cinematic/CinematicSpeech';
import { CINEMATIC_SPEECH_PORTRAIT_SIZE, CINEMATIC_SPEECH_TEXT_Y } from '#base/cinematic/cinematicSpeechLayout';
import { CINEMATIC_SPEECH_DARK, CINEMATIC_SPEECH_TEMPLATE, drawCinematicSpeechLine } from '#base/cinematic/cinematicSpeechText';
import { useRoom } from '#base/context/room';
import { COLLECTIBLE_PET_DIRECTION_DEFAULT, useRoomEngineTexture } from '#base/hooks';
import { Box, findTemplateChild, FlashTextRenderer, readAtGlyphRevision, TemplateElement, TemplateWindow, TemplateWindows, useMissingGlyphRefresh, useTemplate } from '#base/theme';
import { destroyOwnedTexture } from '#base/utils';
import { AvatarImageWidgetHead } from '#base/views/shared/AvatarImageWidgetHead';

const LIGHT = 0xFFF8E8;
/** `AvatarImageWidget.direction`: `southeast` beside the line, `southwest` with the portrait on the right. */
const HEAD_DIRECTION = 2;
const HEAD_DIRECTION_RIGHT = 4;
/** `pet_image:scale` 32: only the 64 graphics exist, so they are drawn at half their size. */
const PET_SCALE = 0.5;

/** `unk_2224a2`: a rect with its corners stepped off. */
const drawRounded = (graphics: Graphics, x: number, y: number, width: number, height: number, color: number, alpha: number = 1) => {
    graphics
        .rect(x + 4, y, width - 8, 2)
        .rect(x + 2, y + 2, width - 4, 2)
        .rect(x, y + 4, width, height - 8)
        .rect(x + 2, y + height - 4, width - 4, 2)
        .rect(x + 4, y + height - 2, width - 8, 2)
        .fill({ color, alpha });
};

/** `unk_5cdc06`: the pointer, a row narrower at a time. */
const drawPointer = (graphics: Graphics, x: number, y: number, size: number, onTop: boolean, color: number) => {
    for (let row = 0; row < size; row++) graphics.rect(x - size + row, y + (onTop ? (-row - 1) : row), (size - row) * 2, 1);

    graphics.fill(color);
};

const drawCard = (graphics: Graphics, { layout: { width, bodyHeight, nameWidth }, content: { portraitRight }, pointerX, pointerOnTop }: CinematicSpeechState) => {
    const pointerY = pointerOnTop ? 24 : (bodyHeight - 2);

    graphics.clear();
    drawRounded(graphics, 3, 25, width - 3, bodyHeight - 22, 0x000000, 0.22);
    drawRounded(graphics, 0, 22, width - 3, bodyHeight - 22, CINEMATIC_SPEECH_DARK);
    drawRounded(graphics, 2, 24, width - 7, bodyHeight - 26, LIGHT);
    drawPointer(graphics, pointerX, pointerY, 11, pointerOnTop, CINEMATIC_SPEECH_DARK);
    drawPointer(graphics, pointerX, pointerY, 8, pointerOnTop, LIGHT);
    drawRounded(graphics, portraitRight ? (width - nameWidth - 12) : 12, 0, nameWidth, 28, CINEMATIC_SPEECH_DARK);
};

/** The letters that show, drawn in the template's own font; again in the client's glyphs once a missing one is in. */
const SpeechLine = ({ element, markup, width, fontSize, tabStops }: { element: TemplateElement; markup: string; width: number; fontSize: number; tabStops: readonly number[] }) => {
    const [ glyphRevision, setGlyphRevision ] = useState(() => FlashTextRenderer.revision);
    const line = useMemo(() => readAtGlyphRevision(glyphRevision, () => {
        const drawn = markup.length ? drawCinematicSpeechLine(element, markup, width, fontSize, tabStops) : undefined;

        return drawn && { texture: Texture.from(drawn.rendered.canvas, true), exact: drawn.exact };
    }), [ element, markup, width, fontSize, tabStops, glyphRevision ]);

    useMissingGlyphRefresh(line?.exact === false, glyphRevision, setGlyphRevision);

    useEffect(() => () => destroyOwnedTexture(line?.texture), [ line ]);

    return line && (
        <pixiSprite
            texture={line.texture}
            eventMode="none"
            roundPixels
        />
    );
};

/** A picture in the middle of the portrait. */
const Portrait = ({ texture, scale }: { texture: Texture | undefined; scale: number }) => texture && (
    <pixiSprite
        texture={texture}
        scale={scale}
        x={Math.floor((CINEMATIC_SPEECH_PORTRAIT_SIZE - (texture.width * scale)) / 2)}
        y={Math.floor((CINEMATIC_SPEECH_PORTRAIT_SIZE - (texture.height * scale)) / 2)}
        eventMode="none"
    />
);

/** `pet_image`, shrunk by half when it is larger than its window (`shrink_on_overflow`). */
const PetPortrait = ({ figure }: { figure: string }) => {
    const texture = useRoomEngineTexture(figure, listener => renderPetFigureTexture(new PetFigureData(figure), { direction: COLLECTIBLE_PET_DIRECTION_DEFAULT, scale: RoomGeometryScaleType.ZoomedIn, posture: 'std', listener }));
    const overflows = !!texture && ((texture.width * PET_SCALE) > CINEMATIC_SPEECH_PORTRAIT_SIZE || (texture.height * PET_SCALE) > CINEMATIC_SPEECH_PORTRAIT_SIZE);

    return (
        <Portrait
            texture={texture}
            scale={overflows ? (PET_SCALE / 2) : PET_SCALE}
        />
    );
};

/** `unk_9ef303`: the furni as `getRoomObjectImage` draws it at scale 1, its icon. */
const FurniPortrait = ({ objectId, category }: { objectId: number; category: number }) => {
    const room = useRoom();
    const texture = useRoomEngineTexture(room && `${room.roomId}|${category}|${objectId}`, async listener => room?.getRoomObjectTexture(objectId, category, new Vector3d(), RoomGeometryScaleType.Icon, listener));

    return (
        <Portrait
            texture={texture}
            scale={1}
        />
    );
};

const SpeechCard = ({ view, onNext }: { view: CinematicSpeechState; onNext: () => void }) => {
    const { content: { speaker, category, objectId, portraitRight }, layout, letters, nextVisible } = view;
    const template = useTemplate(CINEMATIC_SPEECH_TEMPLATE);
    const lineElement = template && findTemplateChild(template.elements, 'speech_text');

    const arrange = ({ root, find }: TemplateWindows) => {
        const name = find('speaker_name');
        const portrait = find('portrait');
        const next = find('next');

        root()?.setWidth(layout.width);
        root()?.setHeight(layout.height);
        find('frame')?.setWidth(layout.width);
        find('frame')?.setHeight(layout.height);
        name?.setX((portraitRight ? (layout.width - layout.nameWidth - 12) : 12) + 10);
        name?.setWidth(Math.min(layout.nameWidth, layout.width - 44));
        portrait?.setX(layout.portrait.x);
        portrait?.setY(layout.portrait.y);
        next?.setX(layout.next.x);
        next?.setY(layout.next.y);
        next?.setWidth(layout.next.width);
        find('next_text')?.setWidth(layout.next.width);
    };

    return (
        <TemplateWindow
            id={CINEMATIC_SPEECH_TEMPLATE}
            arrange={arrange}
            bindings={{
                // The whole card is the button, while it shows one.
                cinematic_speech: nextVisible ? { onPointerTap: onNext } : {},
                frame: {
                    children: (
                        <>
                            <pixiGraphics
                                eventMode="none"
                                draw={(graphics: Graphics) => drawCard(graphics, view)}
                            />
                            {lineElement && (
                                <pixiContainer
                                    x={layout.text.x}
                                    y={CINEMATIC_SPEECH_TEXT_Y}
                                    eventMode="none"
                                >
                                    <SpeechLine
                                        element={lineElement}
                                        markup={(letters < layout.letters.length) ? layout.markup.slice(0, layout.offsets[letters]) : layout.markup}
                                        width={layout.text.width}
                                        fontSize={layout.text.fontSize}
                                        tabStops={layout.tabStops}
                                    />
                                </pixiContainer>
                            )}
                        </>
                    ),
                },
                speech_text: { visible: false },
                speaker_name: { caption: speaker.name },
                avatar: {
                    visible: speaker.kind === 'avatar',
                    children: (speaker.kind === 'avatar') && (
                        <AvatarImageWidgetHead
                            figure={speaker.figure}
                            cropped
                            direction={portraitRight ? HEAD_DIRECTION_RIGHT : HEAD_DIRECTION}
                        />
                    ),
                },
                pet: { visible: speaker.kind === 'pet', children: (speaker.kind === 'pet') && <PetPortrait figure={speaker.figure} /> },
                furni: {
                    visible: speaker.kind === 'furni',
                    children: (speaker.kind === 'furni') && (
                        <FurniPortrait
                            objectId={objectId}
                            category={category}
                        />
                    ),
                },
                next: { visible: nextVisible },
            }}
        />
    );
};

export const CinematicSpeechView = ({ camera, speech }: { camera: CinematicCamera; speech: CinematicSpeech }) => {
    const view = useSyncExternalStore(speech.subscribe, speech.getView);
    const nodeRef = useRef<PixiContainer>(null);

    // The card follows its speaker every frame, without React.
    useLayoutEffect(() => {
        const place = () => {
            const node = nodeRef.current;

            if (!node) return;

            const { x, y, alpha } = speech.position;

            node.x = x;
            node.y = y;
            node.alpha = alpha;
            node.visible = alpha > 0;
        };

        place();

        return camera.addRenderer(place);
    }, [ camera, speech ]);

    return (
        <Box
            ref={nodeRef}
            layout={{ position: 'absolute', left: 0, top: 0 }}
        >
            {view && (
                <SpeechCard
                    view={view}
                    onNext={speech.next}
                />
            )}
        </Box>
    );
};
