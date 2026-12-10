import { GetAssetManager } from '@nitrodevco/nitro-renderer';
import { useEffect, useState } from 'react';

import { loadTexture } from '../../hooks/usePixiTexture';
import { TemplateBinding } from '../templateBindings';
import { TemplateElement } from '../templateData';
import { BITMAP_TAGS, bitmapSourceOf } from './faces/bitmapFace';
import { flashBool } from './templateValues';

/**
 * The bitmaps that take their own size (`fit_size_to_contents`, or a binding's `fitToBitmap`) - what
 * the layout reads their size from - with a redraw as each one loads, so the layout runs again with it.
 */
export const useFittedBitmapSizes = (elements: readonly TemplateElement[], byElement: ReadonlyMap<TemplateElement, TemplateBinding>, imageUrl: ((asset: string) => string) | undefined) => {
    const sources = new Map<TemplateElement, string>();
    const walk = (element: TemplateElement) => {
        if (BITMAP_TAGS.has(element.tag) && (flashBool(element.vars.fit_size_to_contents) || byElement.get(element)?.fitToBitmap)) {
            const src = bitmapSourceOf(element, byElement.get(element), imageUrl);

            if (src) sources.set(element, src);
        }

        element.children.forEach(walk);
    };

    elements.forEach(walk);

    const missing = [ ...new Set(sources.values()) ].filter(src => !GetAssetManager().getTexture(src)).sort().join('\n');
    const [ , setLoaded ] = useState(0);

    useEffect(() => {
        if (!missing) return;

        let cancelled = false;

        for (const src of missing.split('\n')) {
            void loadTexture(src).then((texture) => {
                if (texture && !cancelled) setLoaded(count => count + 1);
            });
        }

        return () => {
            cancelled = true;
        };
    }, [ missing ]);

    return (element: TemplateElement) => {
        const src = sources.get(element);
        const texture = src ? GetAssetManager().getTexture(src) : undefined;

        return texture ? { width: texture.width, height: texture.height } : undefined;
    };
};
