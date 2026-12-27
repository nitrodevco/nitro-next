import { ReactNode } from 'react';

import { TemplateBinding } from '../../templateBindings';
import { TemplateElement } from '../../templateData';
import { TemplateRect } from '../../templateLayout';
import { TemplateViewContext } from '../templateViewContext';

/** What every face is drawn from. Its style is the binding's over the layout's. */
interface TemplateFaceInput {
    element: TemplateElement;
    rect: TemplateRect;
    context: TemplateViewContext;
    binding: TemplateBinding | undefined;
    /** The children of a face that holds them itself (`container_button`). */
    content?: ReactNode;
    variant: string | undefined;
    tintColor: string | undefined;
    caption: string;
    /** The caption as plain text: the component draws it in its variant's text style (`wrapTextChildren`). */
    text: string | undefined;
}

/** What a window type draws of its own, filling its rect, under its children. */
export type TemplateFace = (face: TemplateFaceInput) => ReactNode;
