/** A bundle asset name (flat `<component>-<file>`, no scheme, `/` or extension), as opposed to a url. */
export const isAssetName = (value: string | undefined): value is string => !!value && !/[:/.]/.test(value);
