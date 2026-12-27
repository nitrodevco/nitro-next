/**
 * Where the windows the settings list opens go: at the top of desktop 1, `RIGHT_MARGIN` in from the
 * right, in the window stack like any other. The box is a pixel wider and taller than the template,
 * whose border sits at 1,1. It is a mouse target, so a press on the window's background does not
 * fall through to the room.
 */
import { Region, TemplateBindings, TemplateWindow, TemplateWindows, useTemplate, useWindowActivation } from '#base/theme';

const RIGHT_MARGIN = 200;

interface ToolbarSettingsWindowProps {
    /** The window's id in the window stack. */
    windowId: string;
    /** The window's template. */
    templateId: string;
    bindings?: TemplateBindings;
    arrange?: (windows: TemplateWindows) => void;
    /** The window's height as its code sets it; the layout's otherwise. */
    height?: number;
}

export const ToolbarSettingsWindow = ({ windowId, templateId, bindings, arrange, height }: ToolbarSettingsWindowProps) => {
    const { zIndex, onPointerDown } = useWindowActivation(windowId);
    const template = useTemplate(templateId);

    if (!template) return null;

    return (
        <Region
            interactive
            zIndex={zIndex}
            onPointerDown={onPointerDown}
            layout={{ position: 'absolute', top: 0, right: RIGHT_MARGIN, width: template.width + 1, height: (height ?? template.height) + 1 }}
        >
            <TemplateWindow
                id={templateId}
                height={height}
                bindings={bindings}
                arrange={arrange}
            />
        </Region>
    );
};
