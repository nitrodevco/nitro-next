import { RenderLayer } from 'pixi.js';
import { ReactNode } from 'react';

import { Box } from '../../Box';
import { Frame } from '../../Frame';
import { toCssHexColor, WindowPlacedContext } from '../../utils';
import { TemplateBinding } from '../templateBindings';
import { TemplateElement } from '../templateData';
import { TemplateRect } from '../templateLayout';
import { FrameContentClip } from './FrameContentClip';
import { rectOf } from './templateRects';
import { captionOf, flashString, tintOf } from './templateValues';
import { Flow, TemplateViewContext } from './templateViewContext';

/** The view id of the first root element. */
const ROOT_ID = '0';

interface FrameViewInput {
    element: TemplateElement;
    context: TemplateViewContext;
    id: string;
    rect: TemplateRect;
    flow?: Flow;
    binding: TemplateBinding | undefined;
    ownAlpha: number;
    /** Its children, their escaping windows drawn through the layer its content's crop gives (`FrameContentClip`). */
    childrenIn: (escape: RenderLayer | undefined) => ReactNode;
}

/**
 * A frame: skin and title, with its children placed from its content area, as the client adds them
 * to `_CONTENT`. The root one opens as the window `frame` describes, if any.
 */
export const frameViewOf = ({ element, context, id, rect, flow, binding, ownAlpha, childrenIn }: FrameViewInput): ReactNode => {
    const window = id === ROOT_ID ? context.frame : undefined;
    const resizeDirection = window?.resizeDirection ?? 'none';
    const [ minWidth, maxWidth, minHeight, maxHeight ] = element.limits ?? [ null, null, null, null ];
    // The resized axis takes the layout's limits; the other keeps the template's size, which code
    // sets (`width` while it hides a pane).
    const axisLayout = (resizes: boolean, size: number, min: number | null, max: number | null) => (resizes
        ? { min: min ?? undefined, max: max ?? undefined }
        : { min: size, max: size });
    const horizontal = axisLayout(resizeDirection === 'x' || resizeDirection === 'all', rect.width, minWidth, maxWidth);
    const vertical = axisLayout(resizeDirection === 'y' || resizeDirection === 'all', rect.height, minHeight, maxHeight);
    const frameId = window?.id ?? `${context.idPrefix}${id}`;
    const patchOverride = id === ROOT_ID ? context.rootOverride : undefined;
    const frame = (
        <Frame
            id={frameId}
            name={element.name}
            patchOverride={patchOverride}
            // The code's style, if it sets one.
            variant={binding?.style ?? element.style}
            caption={captionOf(element, context, binding)}
            tintColor={tintOf(element, binding)}
            margins={element.margins ?? [ 0, 0, 0, 0 ]}
            dropShadow={element.dropShadow && {
                distance: element.dropShadow.distance,
                angle: element.dropShadow.angle,
                color: toCssHexColor(element.dropShadow.color),
                alpha: element.dropShadow.alpha,
                blur: element.dropShadow.blur,
            }}
            defaultPosition={window ? window.defaultPosition : { x: 0, y: 0 }}
            centered={window?.centered}
            onTop={window?.onTop}
            keepFullHeightVisible={window?.keepFullHeightVisible}
            keepOnDesktop={!!window}
            onPositionChange={window?.onPositionChange}
            rememberPosition={!!window && (window.rememberPosition ?? true)}
            themePosition={window?.themePosition ?? true}
            rememberSize={window?.rememberSize ?? true}
            draggable={!!window && (window.draggable ?? true)}
            // A pane a patch added (`wrap`, named `<owner>:<name>`) closes the window it is part of.
            onClose={window ? window.onClose : (element.name?.includes(':') ? context.frame?.onClose : undefined)}
            closeButtonVisible={window?.closeButtonVisible}
            // The close button as the code restyles it.
            closeButtonVariant={window?.closeButtonVariant}
            // A help page shows the header's help button.
            helpPage={binding?.helpPage ?? flashString(element.vars.help_page)}
            onHelp={window?.onHelp}
            onPointerTap={window?.onPointerTap}
            onPointerDown={window?.onPointerDown}
            textColor={(binding?.labelColor !== undefined) ? toCssHexColor(binding.labelColor) : undefined}
            headerChildren={(window?.headerChildren || binding?.headerChildren)
                ? (
                        <>
                            {window?.headerChildren}
                            {binding?.headerChildren}
                        </>
                    )
                : undefined}
            // Its own blend, as the frame leaves this box for the desktop.
            alpha={(window && !window.modal) ? ownAlpha : undefined}
            resizeDirection={resizeDirection}
            onResize={resizeDirection !== 'none' ? context.onFrameResize : undefined}
            layout={{ width: rect.width, height: rect.height, minWidth: horizontal.min, maxWidth: horizontal.max, minHeight: vertical.min, maxHeight: vertical.max }}
        >
            <FrameContentClip
                width={rect.width}
                height={rect.height}
                margins={element.margins ?? [ 0, 0, 0, 0 ]}
                variant={binding?.style ?? element.style}
                frameId={frameId}
                frameName={element.name}
                patchOverride={patchOverride}
            >
                {/* A frameless frame crops nothing, so windows escape as they did round it. */}
                {childrenIn}
            </FrameContentClip>
        </Frame>
    );

    return (
        <Box
            pointerTransparent
            layout={rectOf(rect, flow)}
            alpha={ownAlpha}
        >
            {/*
             * A window is the desktop's own child, sorted as it is activated, so the frame moves
             * itself there. A modal's dialog is already in the modal layer (`ModalDialog`).
             */}
            {(window && !window.modal) ? <WindowPlacedContext.Provider value={false}>{frame}</WindowPlacedContext.Provider> : frame}
        </Box>
    );
};
