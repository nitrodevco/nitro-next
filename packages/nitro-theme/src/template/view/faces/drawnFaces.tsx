import { ReactNode } from 'react';

import { Border } from '../../../Border';
import { Box } from '../../../Box';
import { Gradient, GradientDirection } from '../../../Gradient';
import { Region } from '../../../Region';
import { Shape, ShapeKind } from '../../../Shape';
import { TemplateElement } from '../../templateData';
import { FILL } from '../templateRects';
import { flashColor, flashString, flashUint } from '../templateValues';
import { TemplateFace } from './TemplateFace';

/** Any other kind is a rectangle. */
const SHAPE_KINDS = new Set([ 'rectangle', 'round_rectangle', 'ellipse', 'rhombus' ]);

const GRADIENT_DIRECTIONS = new Set<GradientDirection>([ 'up', 'down', 'left', 'right', 'up_left', 'up_right', 'down_left', 'down_right' ]);

/**
 * A face that is only drawn takes no press unless its window has the input bit, so a press lands on
 * what lies under, as in Flash (the reward track's `free_tier_cont` border over its prizes). A
 * window whose code handles the pointer is a `Region`, which takes it either way.
 */
const drawnOnly = (element: TemplateElement, face: ReactNode): ReactNode => (element.params?.events?.includes('input')
    ? face
    : (
            <Box
                pointerTransparent
                eventMode="none"
                layout={FILL}
            >
                {face}
            </Box>
        ));

/**
 * A skinned window is filled with its colour and the skin drawn over it; with `background` set the
 * skin keeps its own colours (`relationship_chooser`'s white style-100 border).
 */
const borderFace: TemplateFace = ({ element, binding, variant, tintColor }) => {
    const fill = (binding?.background ?? element.background) ? flashColor(binding?.color ?? element.color) : undefined;

    return drawnOnly(
        element,
        (
            <>
                {fill && (
                    <Region
                        backgroundColor={fill.hex}
                        backgroundAlpha={fill.alpha}
                        layout={FILL}
                    />
                )}
                <Border
                    variant={variant}
                    tintColor={fill ? undefined : tintColor}
                    layout={FILL}
                />
            </>
        ),
    );
};

/** From the `color1` / `color2`, `mode` and `direction` vars. */
const gradientFace: TemplateFace = ({ element }) => {
    const direction = flashString(element.vars.direction);

    return drawnOnly(
        element,
        (
            <Gradient
                color1={flashUint(element.vars.color1)}
                color2={flashUint(element.vars.color2)}
                mode={element.vars.mode === 'radial' ? 'radial' : 'linear'}
                direction={direction && GRADIENT_DIRECTIONS.has(direction as GradientDirection) ? direction as GradientDirection : undefined}
                layout={FILL}
            />
        ),
    );
};

/** Uses the code's colour over the layout's; a colour with no alpha byte draws opaque. */
const shapeFace: TemplateFace = ({ element, binding }) => {
    const color = flashUint(binding?.color ?? element.color);
    const strokeColor = binding?.strokeColor ?? flashUint(element.vars.stroke_color);
    const kind = flashString(element.vars.shape);

    return drawnOnly(
        element,
        (
            <Shape
                shape={(kind && SHAPE_KINDS.has(kind)) ? kind as ShapeKind : undefined}
                color={(color === undefined) ? undefined : `#${color.toString(16).padStart(8, '0')}`}
                strokeColor={(strokeColor === undefined) ? undefined : `#${strokeColor.toString(16).padStart(8, '0')}`}
                strokeThickness={Number(element.vars.stroke_thickness ?? 0) || 0}
                strokeHsvShade={Number(element.vars.stroke_hsv_shade ?? 0) || 0}
                radius={Number(element.vars.radius ?? 0) || 0}
                layout={FILL}
            />
        ),
    );
};

/** Fills its rect with its colour when it asks for a background. */
export const plainFace: TemplateFace = ({ element, binding }) => {
    const color = (binding?.background ?? element.background) || element.tag === 'background' ? flashColor(binding?.color ?? element.color) : undefined;

    return color
        ? drawnOnly(
                element,
                (
                    <Region
                        backgroundColor={color.hex}
                        backgroundAlpha={color.alpha}
                        layout={FILL}
                    />
                ),
            )
        : null;
};

export const DRAWN_FACES: Readonly<Record<string, TemplateFace>> = {
    border: borderFace,
    gradient: gradientFace,
    shape: shapeFace,
};
