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

/** `ShapeController.normalizeShape`'s kinds; any other is a rectangle. */
const SHAPE_KINDS = new Set([ 'rectangle', 'round_rectangle', 'ellipse', 'rhombus' ]);

const GRADIENT_DIRECTIONS = new Set<GradientDirection>([ 'up', 'down', 'left', 'right', 'up_left', 'up_right', 'down_left', 'down_right' ]);

/**
 * A face that is only drawn - a border, gradient, shape or plain window's fill - takes no press
 * unless its window has the input bit, so a press lands on what lies under it. Flash's
 * `MouseEventProcessor` hands the mouse only to the windows under it with that bit
 * (`groupParameterFilteredChildrenUnderPoint(point, list, 1)`): the reward track's
 * `free_tier_cont` border, drawn over its prizes, never takes their clicks. A window whose code
 * handles the pointer is a `Region`, which takes it over its whole rect either way.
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
 * `WindowRendererItem.render`: a skinned window's bitmap is filled with its colour and the skin
 * drawn over it; with `background` set the skin keeps its own colours (`BitmapSkinRenderer`
 * colourises only without it) - `relationship_chooser`'s white style-100 border.
 */
const borderFace: TemplateFace = ({ element, binding, variant, tintColor }) => {
    const fill = (binding?.background ?? element.background) ? flashColor(binding?.color ?? element.color) : undefined;

    return drawnOnly(
        element, (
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

/**
 * `GradientController`: its `color1` / `color2`, `mode` and `direction` vars, drawn by `GradientSkinRenderer`.
 */
const gradientFace: TemplateFace = ({ element }) => {
    const direction = flashString(element.vars.direction);

    return drawnOnly(
        element, (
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

/**
 * `ShapeController`, drawn by `ShapeSkinRenderer`: its `shape`, `radius` and stroke vars in its
 * colour - the code's over the layout's - where a colour with no alpha byte draws opaque.
 */
const shapeFace: TemplateFace = ({ element, binding }) => {
    const color = flashUint(binding?.color ?? element.color);
    const strokeColor = flashUint(element.vars.stroke_color);
    const kind = flashString(element.vars.shape);

    return drawnOnly(
        element, (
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

/** A plain window: its rect filled with its colour where it asks for a background. */
export const plainFace: TemplateFace = ({ element, binding }) => {
    const color = (binding?.background ?? element.background) || element.tag === 'background' ? flashColor(binding?.color ?? element.color) : undefined;

    return color
        ? drawnOnly(
                element, (
                    <Region
                        backgroundColor={color.hex}
                        backgroundAlpha={color.alpha}
                        layout={FILL}
                    />
                ),
            )
        : null;
};

/** The faces that are only drawn: a border's skin, and what `GradientSkinRenderer` and `ShapeSkinRenderer` draw. */
export const DRAWN_FACES: Readonly<Record<string, TemplateFace>> = {
    border: borderFace,
    gradient: gradientFace,
    shape: shapeFace,
};
