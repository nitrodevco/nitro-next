/**
 * The asset name of a bitmap the Flash client's window layouts draw with - what a `ThemeImage`'s
 * `src` takes, and what `GetAssetManager().getTexture(...)` answers to.
 *
 * `file` is `<library>/<asset name>.png`: the Flash library that has the bitmap
 * (`habbo-room-ui-com`, `habbo-window-manager-com`, ...) and the asset name it has there - the way
 * `getAssetByName` finds it, in the component's own library, else the window manager's.
 * turbo-admin publishes each library's bitmaps in that library's bundle, named after the library:
 * `habbo-room-ui-com/packagecard_icon_hc.png` is `habbo-room-ui-com-packagecard_icon_hc`.
 *
 * That is all this does - extension dropped and `/` turned into `-`.
 */
export const LayoutImage = (file: string): string => file
    .replace(/\.[^./]+$/, '')
    .replace(/\//g, '-')
    // A dot left in the stem goes the same way - `GraphicAssetCollection.removeFileExtension`
    // would otherwise cut the name there.
    .replace(/\./g, '-');
