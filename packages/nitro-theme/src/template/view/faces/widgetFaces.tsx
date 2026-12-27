import { ThemeImage } from '../../../ThemeImage';
import { TemplateValue } from '../../templateData';
import { FILL } from '../templateRects';
import { bitmapVars } from './bitmapFace';
import { plainFace } from './drawnFaces';
import { SeparatorFace } from './SeparatorFace';
import { TemplateFace } from './TemplateFace';

/** The `<type>:`-prefixed vars (`badge_image:zoom_x`), without the prefix. */
const widgetVars = (vars: Record<string, TemplateValue>, type: string): Record<string, TemplateValue> => {
    const prefix = `${type}:`;

    return Object.fromEntries(Object.entries(vars).filter(([ key ]) => key.startsWith(prefix)).map(([ key, value ]) => [ key.slice(prefix.length), value ]));
};

/** By `widget_type`; any other is drawn as a plain window. */
const widgetFace: TemplateFace = (face) => {
    const { element, rect, context, binding } = face;

    if (element.vars.widget_type === 'badge_image') {
        if (!binding?.asset || !context.imageUrl) return null;

        return (
            <ThemeImage
                eventMode="none"
                src={context.imageUrl(binding.asset)}
                greyscale={binding.greyscale}
                bitmap={bitmapVars(widgetVars(element.vars, 'badge_image'))}
                layout={{ ...FILL, width: rect.width, height: rect.height }}
            />
        );
    }

    if (element.vars.widget_type === 'separator') {
        if (!context.imageUrl) return null;

        return (
            <SeparatorFace
                element={element}
                rect={rect}
                context={context}
            />
        );
    }

    return plainFace(face);
};

export const WIDGET_FACES: Readonly<Record<string, TemplateFace>> = {
    widget: widgetFace,
};
