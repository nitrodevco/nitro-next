/**
 * The cinematic camera's screen effects as build 140's `UnknownClass_6a3629.render` paints them: a
 * colour over the whole room, one fading in from its edges, and the shock's two bolts down its sides.
 * Flash draws them anew as vectors every frame; here each is a sprite tinted and faded per frame.
 */
import { Container, Graphics, Sprite, Texture } from 'pixi.js';

import { CINEMATIC_FX_DAMAGE, CINEMATIC_FX_FLASH, CINEMATIC_FX_HEAL, CINEMATIC_FX_LOW_HEALTH, CINEMATIC_FX_POISON, CINEMATIC_FX_SHOCK, CinematicEffect } from '#base/cinematic/cinematicEffects';
import { destroyOwnedTexture } from '#base/utils';

/** How far an edge's colour reaches in, of the shorter side. */
const VIGNETTE_RATIO = 0.24;
const BOLT_COLOR = 12975103;
const BOLT_MARGIN = 12;
const BOLT_STEP = 24;
const RAMP_LENGTH = 256;

/** White, from opaque at its left to nothing at its right. */
const createRamp = (): Texture => {
    const canvas = document.createElement('canvas');

    canvas.width = RAMP_LENGTH;
    canvas.height = 1;

    const context = canvas.getContext('2d');

    if (context) {
        const gradient = context.createLinearGradient(0, 0, RAMP_LENGTH, 0);

        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        context.fillStyle = gradient;
        context.fillRect(0, 0, RAMP_LENGTH, 1);
    }

    return Texture.from(canvas, true);
};

export interface CinematicEffectsLayer {
    render: (effects: readonly CinematicEffect[], width: number, height: number) => void;
    dispose: () => void;
}

/** Draws into `container`, which stays the caller's. */
export const createCinematicEffectsLayer = (container: Container): CinematicEffectsLayer => {
    const ramp = createRamp();
    const sprites: Sprite[] = [];
    const bolts = new Graphics({ eventMode: 'none' });
    let used = 0;
    let width = 0;
    let height = 0;

    const place = (texture: Texture, color: number, alpha: number, x: number, y: number, spriteWidth: number, spriteHeight: number, rotation: number = 0) => {
        let sprite = sprites[used];

        if (!sprite) {
            sprite = new Sprite({ eventMode: 'none' });
            sprites.push(sprite);
            container.addChild(sprite);
        }

        used++;
        sprite.texture = texture;
        sprite.tint = color;
        sprite.alpha = Math.max(0, Math.min(1, alpha));
        sprite.rotation = rotation;
        sprite.position.set(x, y);
        sprite.setSize(spriteWidth, spriteHeight);
        sprite.visible = true;
    };

    const fill = (color: number, alpha: number) => place(Texture.WHITE, color, alpha, 0, 0, width, height);

    const vignette = (color: number, alpha: number) => {
        const reach = Math.min(width, height) * VIGNETTE_RATIO;

        // From the top, the bottom, the left and the right, the ramp turned to run inwards.
        place(ramp, color, alpha, width, 0, reach, width, Math.PI / 2);
        place(ramp, color, alpha, 0, height, reach, width, -Math.PI / 2);
        place(ramp, color, alpha, 0, 0, reach, height);
        place(ramp, color, alpha, width, height, reach, height, Math.PI);
    };

    const drawBolts = (elapsed: number, alpha: number) => {
        for (const x of [ BOLT_MARGIN, width - BOLT_MARGIN ]) {
            bolts.moveTo(x, 0);

            for (let y = BOLT_STEP; y < height; y += BOLT_STEP) bolts.lineTo(x + (Math.sin((y * 2.13) + (elapsed * 0.04)) * 10), y);
        }

        bolts.stroke({ width: 2, color: BOLT_COLOR, alpha: Math.max(0, Math.min(1, alpha * 0.8)) });
    };

    const draw = ({ type, elapsed, opacity, strength }: CinematicEffect) => {
        const amount = opacity * strength;

        switch (type) {
            case CINEMATIC_FX_DAMAGE:
                vignette(13897744, amount * 0.9);
                break;
            case CINEMATIC_FX_POISON:
                fill(6858019, amount * 0.15);
                vignette(3190820, amount * (0.45 + (0.2 * Math.sin(elapsed * 0.005))));
                break;
            case CINEMATIC_FX_FLASH:
                fill(16777215, amount * 0.7);
                break;
            case CINEMATIC_FX_HEAL:
                fill(14221278, amount * 0.15);
                vignette(11730899, amount * 0.7);
                break;
            case CINEMATIC_FX_SHOCK: {
                const flicker = 0.25 + (0.75 * Math.abs(Math.sin(elapsed * 0.065)));

                fill(13236735, amount * flicker * 0.2);
                vignette(8317695, amount * flicker);
                drawBolts(elapsed, amount * flicker);
                break;
            }
            case CINEMATIC_FX_LOW_HEALTH: {
                // A heartbeat a second: a strong beat and a weaker one after it.
                const beat = elapsed * Math.PI * 2 / 1000;
                const pulse = Math.pow(Math.max(0, Math.sin(beat)), 8) + (0.65 * Math.pow(Math.max(0, Math.sin(beat - 1.2)), 14));

                vignette(10158100, amount * Math.min(1, 0.18 + pulse));
                break;
            }
        }
    };

    return {
        render: (effects, viewWidth, viewHeight) => {
            used = 0;
            width = viewWidth;
            height = viewHeight;
            bolts.clear();

            for (const effect of effects) draw(effect);

            for (let i = used; i < sprites.length; i++) sprites[i].visible = false;

            // Over the sprites, however many there are by now.
            container.addChild(bolts);
        },
        dispose: () => {
            for (const sprite of sprites) sprite.destroy();

            sprites.length = 0;
            bolts.destroy();
            destroyOwnedTexture(ramp);
        },
    };
};
