# Runtime views and theme packs: design notes

Status: written 2026-09-25 as a proposal; parts are built since. The built-in theme data (layer 1)
comes from turbo-admin into `themeRegistry`, and view templates (layer 2) are how windows are drawn:
turbo-admin converts each library's Flash layouts into the library's template bundle
(`LayoutTemplateMapper` in turbo-cloud, which mirrors nitro-theme's `layoutToTemplate`), and
`TemplateView` / `useTemplate` / `TemplateWindow` render them (see
[Layout views](../layout-views.md)). The editor the proposal puts in nitro-studio (The tool) is the
admin panel's Theme studio instead (see [Template patches](../template-patches.md)). The rest is
built in other forms than the ones proposed below: a theme pack is a whole library bundle served in
place of the hotel's ([Asset bundles](../asset-bundles.md#theme-packs)), runtime overrides are
template patches, `asset.overlays` and `frame.overrides`
([Template patches](../template-patches.md)), and code plugins are
[client modules](../client-modules.md). Names in the proposal below predate the implementation.

## Goal

A tool for changing nitro-react without rebuilding it:

- add or change theme variants (skins, tints, window layouts, text styles),
- restyle or re-lay-out existing windows and widgets,
- build new custom views,
- and ship it as shareable packs the client loads when needed, instead of compiling it into the
  bundle.

## How Flash and the JS client do it

The Habbo client never loaded behaviour at runtime. It loaded the *look*:

- A `<layout>` XML is a tree of elements (`type`, `style`, rect, `name`, vars). `WindowParser`
  builds it into windows on demand.
- Behaviour is compiled AS3 (`scripts/habbo-as3`, or its JS conversion in `scripts/habbo-js`).
  The controller builds the layout, then finds elements by name and wires them up:
  `_window.findChildByName("buy_button").addEventListener(...)`.
  `findChildByName` appears in 557 files under `scripts/habbo-js`.
- So a layout can move, restyle, resize or re-skin anything, but it cannot add a feature. An
  element the controller does not look up by name is decoration.

That split makes loading views on the fly safe and cheap, and this port should copy it.

## Does it make sense? Yes, with that split

**Performance is not the problem.** A window template is tens to a few hundred nodes, and turning
JSON into React elements takes microseconds to a millisecond. The real costs are the same whether
the tree comes from a TSX file or a template:

- texture uploads and bundle fetches,
- flash-text rasterisation,
- Yoga layout.

The client already pays those at runtime. What an interpreted tree does lose:

- React Compiler memoisation of the tree. Get it back by building the element tree once per
  template (cache it by template id and version) and only re-binding what changes.
- Per-node props merging, which is fine while bindings are resolved once per render, not per
  node per frame.

The network cost is a small JSON file per window, zipped into a `.nitro` like the library template
bundles now are and lazy-loaded the way `lazyBundleForAsset` pulls in a library's bundle.

**The real risks are elsewhere:**

1. **Type safety.** Bindings become strings, so a renamed element silently stops working, as it
   did in the Flash client. Mitigate with a schema for each window that lists the named slots its
   controller binds, and validate every template against it at load time and in the tool.
2. **Security.** Shared packs are untrusted input. Templates must be pure data: no code, no
   expressions that evaluate, no packet sending by name; only whitelisted components and
   bindings. Code plugins (below) are separate, and only the hotel operator installs them.
3. **Versioning.** A template written against one controller's slot schema breaks when the
   controller changes. Every pack declares `schemaVersion` and the slot-schema version per
   window. If a template is invalid or stale, log it and fall back to the built-in view; never
   render half of it.
4. **Drift discipline.** The built-in views are held to Flash by `scripts/drift`. Overrides are
   hotel customisation on top of that, not a replacement; the built-ins stay in TS and stay
   checked.

## Proposed architecture

Three layers, in order of risk and effort, each useful on its own.

### 1. Theme packs: data only, low risk, do this first

The `*_VARIANTS` tables are already data wearing TS syntax: a sheet id, a `windowLayout(...)`
name, a tint colour, a text style. Move them to JSON (now `theme-variants.json`, read through
`themeRegistry` / `useThemeVariant`):

- The built-in variant tables are generated JSON in the `theme` bundle. (Done: turbo-admin builds
  it from the client release's window manager library, `Turbo.Habbo/Client/Theme` in
  turbo-cloud, into that library's bundle.)
- A pack adds or overrides entries by `(type, style id)` and ships its own art atlas. Asset
  names are already globally unique by path, so the pack gets its own prefix
  (`pack-<id>-...`).
- `useThemeVariant` reads from a registry: built-ins merged with the active packs, in order.
- Custom style ids use a reserved range (for example 90000+), so a pack can never collide with
  a Flash id.

### 2. View templates: look without logic

- **Format:** JSON, not XML: the same model as Flash's layout (element type, style, layout box,
  name, vars), parsed natively with no XML parser at runtime. (Built: the Flash layouts are the
  templates; see Status.)
- **Renderer:** `<TemplateView id="catalog_ubuntu" bind={...} />` walks the tree and maps each
  element type to a theme component (`Frame`, `Button`, `ThemeText`, `Region`, ...). It uses the
  element-description mapping the generator already knows.
- **Binding:** a hook such as `useTemplate('catalog_ubuntu', slots)` passes named slots in:
  `{ header_title: { text }, buy_button: { onPointerTap, disabled }, item_grid: <CatalogGrid/> }`.
  Slots can be props or whole React subtrees, so complex parts (grids, room previews) stay in
  real code, and the template only positions them.
- **Controllers stay in TS.** A window that supports overrides becomes controller plus default
  template instead of a hand-written view, opted in one window at a time. Start with the windows
  hotels want to restyle: catalog layouts (already a data-driven, layout-code-keyed system), the
  navigator, the toolbar, and the infostand.
- **Custom pages that need no new logic** can be built from templates plus a small action
  vocabulary: `openWindow`, `openClientLink`, `openCatalogPage`, `showUrl`. Each is already a
  client link (`openClientLink`), so actions are strings the client already validates.

### 3. Code plugins: new behaviour, trusted only

A truly new feature (a new packet, a new store) needs code. Load it as an ES module from a URL
with a dynamic `import()`:

- The host exposes one versioned API object: the theme kit, `TemplateView`, stores through
  selectors, `send`/`subscribe`, and `registerWindow`. React and Pixi are shared through an
  import map, so a plugin does not bundle its own copies.
- Only the hotel operator installs plugins, through the config file, never through a pack a
  user shares. Plugins are pinned by content hash.
- Treat this as a separate project: the host API becomes a public contract, which is the part
  that costs real maintenance.

## The tool

Put it in `nitro-studio`. It already manages bundles, workspaces and versions, serves
the hotel's assets, and has a preview surface (`src/preview`). Pages:

- **Theme editor:** pick a `(type, style)`, see it rendered at several sizes and states with a
  tint applied (an untinted preview hides tint-dependent defects; see `docs/staying-in-step.md`),
  then edit the entry or import art. Its art is cut by the same rules as the client's theme
  (`skinLayers` in nitro-theme, which turbo-admin's `SkinArt` follows).
- **Template editor:** a tree plus property panel and a live preview. The preview is a real
  nitro-react page mounted with mock slot data from each window's slot schema. Validation runs
  as you edit: unknown slot, missing required slot, unknown style id.
- **Pack builder:** writes `<pack>.nitro` (the templates' JSON, variant JSON, an atlas, and a
  manifest with id, version, schemaVersion and the client revision). The client lists packs in
  `nitro-config.json` (`theme.packs`, `views.packs`).
- **Dev loop:** Nitro Studio pushes pack changes to a running `yarn dev` over a websocket and
  the client swaps the registry entry: hot reload without a Vite rebuild.

## Production checklist

- Content-hashed pack URLs with immutable caching; the manifest in `nitro-config.json` names
  the hashes.
- Preload the packs for windows open at boot (`asset.bundles.preload`). Everything else is
  fetched on first open; `useRevealWhenSettled` already hides the frame until it has laid out.
- Validate at load with the schema, fall back to the built-in, and report once per template.
- Memoise the parsed tree by `(templateId, packVersion)`.
- Add a drift-style check in Nitro Studio: every template validated against the current
  slot schemas before a pack is published.

## Recommendation

Build layer 1, then layer 2 for a handful of windows, then decide about layer 3. Theme packs and
look-only templates give most of the "easy modification" value, keep behaviour typed and
checked, and are safe to share. Loading arbitrary views with logic on demand is where cost and
risk grow; hold it back until a concrete feature needs what templates plus client-link actions
cannot express.
