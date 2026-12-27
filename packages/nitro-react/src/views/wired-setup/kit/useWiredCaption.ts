/**
 * Resolves captions the way Flash windows take them: a literal, or `${localization.key}` anywhere in
 * the text. Element ports keep Flash's caption strings verbatim and the kit resolves them here.
 */
import { useInterpolate } from '#base/context/system';

/** Call the resolver on every caption, tooltip and option label a component shows. */
export const useWiredCaption = (): ((caption: string | null | undefined) => string) => {
    const interpolate = useInterpolate();

    return caption => (caption ? interpolate(caption) : '');
};
