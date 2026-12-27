/**
 * The asset name of a bitmap the Flash client's window layouts draw with: what a `ThemeImage`'s
 * `src` takes and `GetAssetManager().getTexture(...)` answers to.
 *
 * `file` is `<library>/<asset name>.png`: the Flash library that has the bitmap (the component's
 * own, else the window manager's) and the asset's name there. turbo-admin publishes each library's
 * bitmaps in that library's bundle, so `habbo-room-ui-com/packagecard_icon_hc.png` is
 * `habbo-room-ui-com-packagecard_icon_hc`.
 */
export const LayoutImage = (file: string): string => file
    .replace(/\.[^./]+$/, '')
    .replace(/\//g, '-')
    // A dot left in the stem goes the same way: `GraphicAssetCollection.removeFileExtension` would
    // cut the name there.
    .replace(/\./g, '-');
