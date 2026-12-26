/**
 * `TextController.set text`: a caption that starts with `${` is the text of the key up to the first
 * `}` (`slice(2, indexOf("}"))` - with no `}`, the last character is dropped, which is how a layout's
 * unclosed `${key ` still finds its key); any other caption shows as it is, a `${...}` inside it
 * included - a player's note or gift message is never read as a text key.
 */
export const localizeCaption = (caption: string | undefined, resolveText: (text: string) => string): string => {
    if (!caption?.startsWith('${')) return caption ?? '';

    return resolveText(`\${${caption.slice(2, caption.indexOf('}'))}}`);
};

/** A text with each `${key}` in it read, a key with no text left as it is. A text may name another: read through, a few levels deep. */
export const resolveTextKeys = (text: string, resolveText: (key: string) => string | undefined): string => {
    for (let depth = 0; depth < 4 && text.includes('${'); depth++) text = text.replace(/\$\{([^}]+)\}/g, (whole, key: string) => resolveText(key) ?? whole);

    return text;
};
