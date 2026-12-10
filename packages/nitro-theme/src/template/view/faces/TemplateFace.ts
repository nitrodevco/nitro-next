import { ReactNode } from 'react';

import { TemplateBinding } from '../../templateBindings';
import { TemplateElement } from '../../templateData';
import { TemplateRect } from '../../templateLayout';
import { TemplateViewContext } from '../templateViewContext';

/**
 * What a face is drawn from: the element, its laid-out rect and its binding, and what every face
 * reads of them - its style (the binding's over the layout's), its tint and its caption.
 */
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
