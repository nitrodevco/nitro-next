/**
 * What the wired cinematic camera lays over the room - build 140's `UnknownClass_6a3629`, from its
 * `cinematic_camera` template: the screen effects, the black bars that come in from the top and the
 * bottom, and the indicator in the upper one. The bars take the mouse from the room under them. The
 * blur and the darkness are the room's own (`CinematicRoomLayers`), the skip button lies over the
 * chat (`CinematicSkipView`).
 */
import { Container as PixiContainer } from 'pixi.js';
import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';

import type { CinematicCamera } from '#base/cinematic/CinematicCamera';
import { useTranslation } from '#base/context/system';
import { useViewportSize } from '#base/hooks';
import { Box, TemplateWindow, TemplateWindows, useLatest } from '#base/theme';

import { createCinematicEffectsLayer } from './cinematicEffectsLayer';
import { CinematicSpeechView } from './CinematicSpeechView';

const TEMPLATE = 'habbo-room-ui-com/cinematic_camera_xml';
const INDICATOR = 'habbo-room-ui-com-cinematic_camera_indicator';
const INDICATOR_WIDTH = 32;
const INDICATOR_HEIGHT = 26;
/** The bars' height, of the view's. */
const BAR_RATIO = 0.12;

export const CinematicCameraView = ({ camera }: { camera: CinematicCamera }) => {
    const t = useTranslation();
    const { width, height } = useViewportSize();
    const { progress, indicatorFrame, speeches } = useSyncExternalStore(camera.subscribe, camera.getFrame);
    const effectsRef = useRef<PixiContainer>(null);
    const sizeRef = useLatest({ width, height });

    // The effects change every frame: they are drawn as the camera shows them, without React.
    useLayoutEffect(() => {
        const container = effectsRef.current;

        if (!container) return undefined;

        const layer = createCinematicEffectsLayer(container);
        const render = () => layer.render(camera.effects, sizeRef.current.width, sizeRef.current.height);
        const remove = camera.addRenderer(render);

        render();

        return () => {
            remove();
            layer.dispose();
        };
    }, [ camera, sizeRef ]);

    const barHeight = Math.round(height * BAR_RATIO * progress);

    const arrange = ({ find }: TemplateWindows) => {
        const middle = height * BAR_RATIO * progress / 2;

        for (const name of [ 'cinematic_indicator_icon', 'cinematic_indicator' ]) {
            const window = find(name);

            window?.setY(Math.max(1, Math.round(middle - (window.height / 2))));
        }
    };

    return (
        <>
            <pixiContainer
                ref={effectsRef}
                eventMode="none"
            />
            {(barHeight > 0) && (
                <pixiGraphics
                    eventMode="none"
                    draw={(graphics) => {
                        graphics.clear()
                            .rect(0, 0, width, barHeight)
                            .rect(0, height - barHeight, width, barHeight)
                            .fill(0x000000);
                    }}
                />
            )}
            {(progress > 0) && (
                <Box
                    pointerTransparent
                    layout={{ position: 'absolute', left: 0, top: 0 }}
                >
                    <TemplateWindow
                        id={TEMPLATE}
                        width={width}
                        height={height}
                        arrange={arrange}
                        bindings={{
                            cinematic_indicator: { caption: t('wired.cinematic.indicator'), alpha: progress },
                            cinematic_indicator_icon: {
                                alpha: progress,
                                asset: INDICATOR,
                                frame: { x: indicatorFrame * INDICATOR_WIDTH, y: 0, width: INDICATOR_WIDTH, height: INDICATOR_HEIGHT },
                            },
                            cinematic_skip: { visible: false },
                        }}
                    />
                </Box>
            )}
            {speeches.map(speech => (
                <CinematicSpeechView
                    key={speech.key}
                    camera={camera}
                    speech={speech}
                />
            ))}
        </>
    );
};
