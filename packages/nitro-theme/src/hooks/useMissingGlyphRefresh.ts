import { useEffect } from 'react';

import { FlashTextRenderer } from '../font/flash-text';

/**
 * `read()`, drawn at a font revision. The React Compiler keys a memo on what its callback reads, not
 * on the dependency list, so a render memo must read the revision to draw again.
 */
export const readAtGlyphRevision = <T>(_revision: number, read: () => T): T => read();

/**
 * Draws a text again once the glyphs it fell back to browser text for have loaded. `refresh` sets
 * the `FlashTextRenderer.revision` the text is drawn at. Only a fallen-back text listens, so the
 * rest of the screen is not rasterised again.
 */
export const useMissingGlyphRefresh = (fellBack: boolean, revision: number, refresh: (revision: number) => void): void => {
    useEffect(() => {
        if (!fellBack) return undefined;

        // The glyphs landed between the render and this effect.
        if (FlashTextRenderer.revision !== revision) {
            refresh(FlashTextRenderer.revision);

            return undefined;
        }

        if (!FlashTextRenderer.glyphsPending) return undefined;

        return FlashTextRenderer.onGlyphsAdded(() => refresh(FlashTextRenderer.revision));
    }, [ fellBack, revision, refresh ]);
};
