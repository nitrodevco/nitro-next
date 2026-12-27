import { TemplateFrameOptions, useLatest } from '@nitrodevco/nitro-theme';
import { useState } from 'react';

/**
 * A template window's `frame` options, made once, since a new object would redraw the whole
 * template. `onClose` always calls the caller's latest one, so it is never a stale copy.
 */
export const useTemplateFrame = (options: TemplateFrameOptions): TemplateFrameOptions => {
    const onClose = useLatest(options.onClose);

    // A frame its caller gave no close stays without one.
    const [ frame ] = useState<TemplateFrameOptions>(() => (options.onClose ? { ...options, onClose: () => onClose.current?.() } : options));

    return frame;
};
