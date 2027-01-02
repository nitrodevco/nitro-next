# Asset bundles

Everything the client draws comes in a `.nitro` bundle, the zip archive the room engine loads
furniture, pets and figures from, so one `AssetManager` holds every bitmap and
`GetAssetManager().getTexture(<name>)` reaches any of them from anywhere. The client ships no bitmap
and no sound of its own: each is a Flash library's, in the bundle turbo-admin builds of that library.
It ships only its fonts, which `scripts/build-asset-bundles.ts` packs:

```sh
yarn workspace @nitrodevco/nitro-react build-asset-bundles     # all of them
node scripts/build-asset-bundles.ts fonts                      # or just this one
```

| Bundle | Holds |
|---|---|
| `fonts` | the captured `*.air51.json` AIR bundles |
| `fonts-extended` | the rest of the same captures (Cyrillic, Greek, Latin Extended-B and beyond), loaded the first time a text has a glyph `fonts` lacks |
| `font-faces` | the `.ttf` faces the browser falls back to |

The faces are in the window manager's library too, and the glyphs the captures hold. They stay here
because turbo-admin's bundles leave a library's fonts out: every boot loads the window manager's
bundle, which all of that library's fonts would make nearly four times as large.

The window templates are built in turbo-admin from a client release and served from
images.nitrodev.co, one bundle per Flash library, named after it and loaded from
`asset.bundles.templates` with `%libname%` the library
(`loadTemplateBundle`). Each holds `templates.json` - the library's `<layout>`s converted by the
theme's `layoutToTemplate`, keyed `<library>/<asset>` (`habbo-toolbar-com/purse_xml`) - and every
bitmap of the library, including those no layout names, named `<library>-<asset>`: the art views
draw with `LayoutImage('<library>/<asset>.png')`. The window manager's bundle also carries the UI
theme, as the Habbo client draws its window skins from that library: every window skin's sprite on
one sheet (`theme.png`, `theme_spritesheet.json`) and `theme-variants.json` - every variant, the
cascade and the icon set's rects (`themeRegistry.ts`) - read by `preloadThemeAssets`. A bitmap a
layout finds in the window manager's library is only in `habbo-window-manager-com`'s bundle, which
`useTemplate` loads with any library's and the preload fetches at boot. Any other library's bundle
loads the first time one of its bitmaps is asked for (`lazyBundleForAsset`: a Flash asset name has
no `-`, so the library is the name up to its last one). A few seconds after login the inventory's,
catalogue's, quests' and games' are loaded in the background (`loadBackgroundLibraries`), one at a
time, so their windows are not waiting for a download when first opened.

Each `templates.json` names the client release it was built from in `version`
(`GetAssetManager().getBundleFile('<library>', 'templates').version` in the page). Cloudflare keeps a
bundle for four hours, and keeps a separate copy for requests with an `Origin` header, as the
client's have: after a release goes up, the client can draw the previous one's templates while `curl`
already gets the new ones. A query string on the url (`?v=147`) reaches the new copy.

The chat styles are a library's bundle too, as the Habbo client reads them from its
`habbo-free-flow-chat-com` library: `bundled/templates/habbo-free-flow-chat-com.nitro`, loaded as
`habbo-free-flow-chat-com` (preloaded - the room's chat needs it), with the bitmaps named as the
library names them (`habbo-free-flow-chat-com-style_<assetId>_<file>`, and the chat history tray's
`habbo-free-flow-chat-com-tray_bar`, `-close_x`, `-scrollbar_thumb` ...) and
`chat-style-definitions.json` beside them. turbo-admin builds it from the hotel's chat bubbles
(Appearance > Chat bubbles) on every change there, with the library's other bitmaps; players get it
with the next publish. Nitro Studio builds the same bundle for a workspace. Who may pick a style
goes by its flags (`chat/chatStyleAccess.ts`), the same rule as Turbo's `ChatStyles.CanSpeakWith`:
change both together. The renderer's own bitmaps are library bundles too, as the Habbo
client keeps them: the Variable FX in `bundled/templates/habbo-room-object-visualization-lib.nitro`
(loaded by the room engine's `VariableFxAssetLibrary`) with `variable-fx-tables.json` beside them,
and the avatar additions in `bundled/templates/habbo-avatar-render-lib.nitro` beside the avatar
data's tables (geometry, part sets, actions, ... - which `LoadAvatarData` reads and lets go of),
preloaded because the room draws the additions by name. Both keep the library's bitmap names.

The client's own sounds - the UI's, the games' and the cuckoo clock's - are the sound library's:
`bundled/templates/habbo-sound-manager-flash10-com.nitro`, which turbo-admin builds from the client
release with each sound as `<asset>.mp3`. `HabboSoundManager` loads it the first time one plays and
decodes the bytes (`getBundleBinary`). A hotel that has not published it plays none of them.

Two screens load a library by name and let go of it (`unloadAssetBundle`) once they are done, as
nothing else draws from it: the loading screen `habbo-air` - its frame and photos, before anything
else (`NitroView`) - and the new user flow `habbo-loader-ui`, beside `habbo-friend-bar-com`, which
stays (`OnboardingComponent`).

turbo-admin builds every library the release has, so a new one can be drawn from once the hotel has
published it. The client ships no copy: a library the hotel has not published, or with
`asset.bundles.templates` unset, is not drawn - the loading screen has no photo without `habbo-air`,
and no window has its chrome without the window manager's.

### Theme packs

A hotel that wants another look ships only the libraries it changes.
`asset.bundles.templates.overrides` names a url per library, `{ "<library>": "<url>" }` (or that
object as JSON text, as a launch parameter or hotel variable arrives); every other library still
comes from `asset.bundles.templates` (`GetTemplateBundleUrl` in `nitro-api`, read alike by
`assetBundleUrl` and the avatar render and room object visualization library loads). A pack's
bundle is a whole library bundle - a copy of the hotel's with its changes - loaded under the
library's own name, so nothing that asks for the library or its bitmaps knows the difference.

A pack url that does not load - its files no longer served (a theme plugin uninstalled but its
variables kept), a 404, something that is not a bundle - falls back to the hotel's own library from
`asset.bundles.templates`, logged once per library and page load (`DownloadTemplateBundle` in
`nitro-renderer`): the hotel loses the pack's look for that library, never its window chrome, and
the dead url is not requested again until the page reloads.

- **The chrome** is the window manager's bundle: `theme.png`, `theme_spritesheet.json` and
  `theme-variants.json`, as above.
- **The text styles** are the window manager's too, as the Habbo client reads them from that
  library's style sheet (`TextSkinRenderer.parse` -> `TextStyleManager.setStyles`): a
  `text-styles.json` in the bundle sets each style it names to another style's name
  (`"u_regular": "regular"` - Volter in place of Ubuntu) or to the `FlashTextFormat` fields it
  changes (`{ "fontFamily": "Volter", "fontSize": 9, "antiAliasType": "normal" }`). The hotel's
  `text.styles.overrides`, in the same form, applies over the theme's without a bundle. See
  `setTextStyleOverrides` and [Text](text.md).
- **The faces a layout names itself** - a text's `font_face` var, which sets the face over the
  text's style, so no style override reaches it (the room UI library alone has 68 such Ubuntu
  texts, the room chat input among them) - are the window manager bundle's too: a
  `text-faces.json` sets each face it names, as layouts name it (`Ubuntu`, `Ubuntu bold`, `Volter`,
  `Volter Bold`), to another face (`"Ubuntu bold": "Volter Bold"`) or to the `FlashTextFormat`
  fields it changes, as above. Its fields win over the text's own vars, `font_size` included; a
  face alone keeps the text's size. The hotel's `text.faces.overrides`, in the same form, wins over
  the theme's for each face it names. See `setFontFaceOverrides`.
- **A window's colour** is its layout's: a frame's `color` (`IWindow.color`) tints every `colorize`
  piece of its skin, so the navigator's `0xff418db0` is in `habbo-new-navigator`'s layout, not the
  theme. A pack recolours one window by overriding that window's library, every window without a
  colour of its own through the frame variants' `tintColor`, and the Volter frames' own colours are
  styles 0 (blue), 1 (grey) and 2 (yellow).

A bundle holds its bitmaps in one of two ways: one PNG entry, and texture, each, or on one sheet with
a Pixi `SpritesheetData` manifest (`<name>.png` + `<name>_spritesheet.json`), one GPU upload the
per-asset textures share. `<name>.json` is the asset data (the collection's name and its assets);
every other JSON entry is a table for that bundle's own consumer, read back with `getBundleFile`, and
anything else is bytes (`getBundleBinary`).

The rules:

- **A bitmap's name is `<library>-<asset>`**, the asset's name in the library without its `_png`.
  `LayoutImage` builds it from `<library>/<asset>.png`, any remaining `.` turned into `-`:
  `GraphicAssetCollection.removeFileExtension` cuts a name at its last dot, which would make
  `x-0.12.png` and its `x-0.2.png` sibling arrive as one asset. `scripts/drift/assets.py` holds every
  name in the client's sources to the library as `scripts/habbo-js-resources` has it.
- **Add no bitmap to the client.** Draw the library's. Anything else goes in a bundle the hotel serves.
- **The files under `public/assets` are build input, not files the client fetches.**
  `vite.config.ts`'s `pruneBundledAssets` deletes them from `dist/` after the build, by the `absorbed`
  list in `public/assets/bundles/bundles.json`. There is no url fallback behind a bundle: a missing
  asset is a console error, not a slow path.
- **Rebuild after touching anything under `public/assets/**`.** A bundle a revision behind does not
  fail; `scripts/drift/asset_bundles.py` finds it by the digest in `bundles.json`.
- **What is preloaded is `asset.bundles.preload` in `nitro-config.json`**, fetched by
  `preloadAssetBundles()` before the first view renders. A Flash library's bundle that is not
  preloaded loads lazily, as above (`lazyBundleForAsset` in `utils/assetBundles.ts`). `font-faces`
  is not preloaded either; `preloadFlashFonts` starts it in the background.
  `scripts/drift/bundle_loading.py` requires every bundle built here to be preloaded or loaded by
  name in code: a bundle reached by neither is never used.
- **The builder owns `public/assets/bundles/`.** A full run deletes the archives the previous
  `bundles.json` lists that the current table no longer builds, so a renamed bundle leaves no old
  file behind to be served. A `.nitro` no manifest ever named is left alone.
- **A `ThemeImage`'s `src` is an asset name or a url**, told apart by `isAssetName` - a name has no
  scheme, no `/` and no `.`. Either way it resolves to a `Texture` through the asset manager; a
  bundled bitmap is never fetched by url.
