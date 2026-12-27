/**
 * The captured faces (`FLASH_FACES`' keys) by name lower-cased without spaces, `_` or `-`, with
 * `italic` for `Italics`.
 */
const CAPTURED_FACE_NAMES: Readonly<Record<string, string>> = {
    ubuntu: 'Ubuntu',
    ubuntubold: 'UbuntuBold',
    ubuntuitalic: 'UbuntuItalics',
    ubuntuitalics: 'UbuntuItalics',
    ubuntubolditalic: 'UbuntuBoldItalics',
    ubuntubolditalics: 'UbuntuBoldItalics',
    ubuntucondensed: 'UbuntuCondensed',
    volter: 'Volter',
    volterbold: 'VolterBold',
};

/**
 * The captured face a `font_face` names, whatever its case and spacing (`Ubuntu bold`,
 * `UbuntuBold`). `undefined` for any other (a device font, or a theme's own).
 */
export const capturedFontFace = (face: string): string | undefined => CAPTURED_FACE_NAMES[face.toLowerCase().replace(/[\s_-]+/g, '')];
