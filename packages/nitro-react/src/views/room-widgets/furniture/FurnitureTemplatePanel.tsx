/**
 * A furni widget's window that is no frame (a card, a plaque, a note), drawn from its template where
 * the widget's code puts it. The template does the dragging, as its layout says.
 */
import { useViewportSize } from '#base/hooks';
import { Box, TemplateWindow, TemplateWindowProps, useTemplate } from '#base/theme';

export interface FurnitureTemplatePanelProps extends Omit<TemplateWindowProps, 'frame' | 'part'> {
    /** `center()` on the desktop, or the desktop point the code builds the window at. */
    position: 'center' | { x: number; y: number };
    /**
     * The window's size once its code has sized it in `arrange`, for placing and holding it; the
     * layout's otherwise. The template itself is built at its layout size.
     */
    size?: { width: number; height: number };
}

export const FurnitureTemplatePanel = ({ position, size, ...props }: FurnitureTemplatePanelProps) => {
    const template = useTemplate(props.id);
    const viewport = useViewportSize();

    if (!template) return null;

    const width = size?.width ?? props.width ?? template.width;
    const height = size?.height ?? props.height ?? template.height;
    // The middle of the desktop, never off its top left.
    const left = (position === 'center') ? Math.max(0, Math.floor((viewport.width - width) / 2)) : position.x;
    const top = (position === 'center') ? Math.max(0, Math.floor((viewport.height - height) / 2)) : position.y;

    return (
        // Only its place on the desktop, with nothing to hit: the window drags away from this box
        // (its root moves inside it), and a hit box here cut every part dragged out of it off from
        // the pointer, so the plaque could no longer be grabbed there and the press went to the
        // room.
        <Box
            pointerTransparent
            layout={{ position: 'absolute', left, top, width, height }}
        >
            <TemplateWindow {...props} />
        </Box>
    );
};
