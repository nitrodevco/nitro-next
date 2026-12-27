/**
 * The wired form fields that can refuse a save (every `ValueOrVariableSection`). The first error is
 * shown, before the element's own `validate()`; a copy to the clipboard asks the same. A source
 * answers `null` while it is valid or not active (hidden or disabled).
 */
export type WiredFormValidationSource = () => string | null;

const sources = new Set<WiredFormValidationSource>();

/** Call on build; call the returned function on dispose to remove the source. */
export const registerWiredFormValidationSource = (source: WiredFormValidationSource): (() => void) => {
    sources.add(source);

    return () => {
        sources.delete(source);
    };
};

/** The first error any source reports. */
export const getWiredFormValidationError = (): string | null => {
    for (const source of sources) {
        const error = source();

        if (error !== null) return error;
    }

    return null;
};
