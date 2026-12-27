/**
 * Not in Flash. Reports a template patch's `font_face` that names a face the page cannot draw
 * (`patch.unmatched`, reason `font_face:<face>`), instead of letting the text silently take the
 * browser's default face. Drawable means shipped by the client, or had by the page (a device font,
 * or one a theme loaded with `document.fonts`). The page is asked only once its fonts have loaded,
 * so a face a theme is still loading is not reported.
 */
import { capturedFontFace, TemplateElementInput, TemplatePatch, TemplatePatchOp } from '@nitrodevco/nitro-theme';

import { reportClientExtension } from '#base/commands/client-modules/clientExtensionReports';

/** As a report names them. */
const SHIPPED_FACES = 'Ubuntu, Ubuntu bold, Ubuntu italic, Ubuntu bold italic, Ubuntu condensed, Volter, Volter Bold';

const drawable = new Map<string, Promise<boolean>>();
/** Each owner, template and face reported once. */
const reported = new Set<string>();

/** The page has the face when text in it measures differently from both generic fallbacks. */
const pageHasFace = (face: string): boolean => {
    const ctx = document.createElement('canvas').getContext('2d');

    if (!ctx) return true;

    const sample = 'mmmmmmmmmmlli1WQ@#';

    return [ 'monospace', 'serif' ].some((generic) => {
        ctx.font = `72px ${generic}`;

        const fallback = ctx.measureText(sample).width;

        ctx.font = `72px "${face.replace(/"/g, '')}", ${generic}`;

        return ctx.measureText(sample).width !== fallback;
    });
};

const canDraw = (face: string): Promise<boolean> => {
    if (capturedFontFace(face)) return Promise.resolve(true);

    let known = drawable.get(face);

    if (!known) drawable.set(face, (known = document.fonts.ready.then(() => pageHasFace(face), () => pageHasFace(face))));

    return known;
};

const facesOfElement = (element: TemplateElementInput, faces: Set<string>) => {
    const face = element.vars?.font_face;

    if ((typeof face === 'string') && face.length) faces.add(face);

    for (const child of element.children ?? []) facesOfElement(child, faces);
};

/** A function of the window's context is not read here. */
export const templatePatchFontFaces = (ops: readonly TemplatePatchOp[]): string[] => {
    const faces = new Set<string>();

    for (const op of ops) {
        if ('set' in op) {
            const face = op.set.vars?.font_face;

            if ((typeof face === 'string') && face.length) faces.add(face);
        }

        if ('add' in op) facesOfElement(op.add, faces);
        if ('wrap' in op) facesOfElement(op.wrap, faces);
    }

    return [ ...faces ];
};

/** Reports each face `patch` names that the page cannot draw. */
export const checkTemplatePatchFontFaces = (patch: TemplatePatch): void => {
    if ((typeof patch.ops === 'function') || (typeof document === 'undefined')) return;

    for (const face of templatePatchFontFaces(patch.ops)) {
        void canDraw(face).then((ok) => {
            const key = `${patch.owner}|${patch.template}|${face}`;

            if (ok || reported.has(key)) return;

            reported.add(key);

            const message = `${patch.template}: ${patch.owner}'s patch sets font_face '${face}', which is no face the client ships or the page has loaded: drawn in the browser's default. The client ships ${SHIPPED_FACES}.`;

            console.warn(`[TemplatePatches] ${message}`);
            reportClientExtension({ owner: patch.owner, kind: 'patch.unmatched', subject: patch.template, reason: `font_face:${face}`, message });
        });
    }
};
