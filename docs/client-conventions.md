# Client code conventions

Conventions for writing and reviewing `packages/nitro-react` code. Paths are relative to that
package, except `scripts/drift/`, the local (git-ignored) drift checks at the repository root -
see [Staying in step](staying-in-step.md). Nitro Studio UI follows that application's own
conventions; the client's Pixi-only rule does not apply to it.

```
src/
  index.tsx     Mounts `Nitro`, the boot: the config first, then the gamedata beside the
                renderer's bundles behind `NitroView`'s loading screen, the connection last.
                `MainView` registers the packet handlers and mounts the windows and the room.
  commands/     Plain functions that send packets and write stores - `<feature>/<name>Commands.ts`,
                in the same feature directories as `handlers/` - and the `on<Event>` work a
                packet or a room engine event hands them.
  context/      Zustand stores, one feature per directory. `context/communication` is the one
                React context that is not a store: the socket, read with `useWebSocketContext()`
                for `send`.
  handlers/     Incoming packet listeners, registered once per connection.
  hooks/        React hooks. `hooks/room` is the room engine's event side.
  components/   Wiring: mounts, permissions, callbacks; renders a view.
  views/        Presentation, one window or widget per directory; `views/shared` holds what
                several windows draw (product icons, badge images, grid overlays).
  theme/        `#base/theme`: re-exports the Pixi UI kit from `packages/nitro-theme` (Frame, Box,
                Button, ThemeText, ...), configures it for the client (`themeHost.ts`) and adds
                what only the client has (`TemplateWindow`, `useTemplate`, the room stage under
                the UI). Do not add feature code here or in `nitro-theme`.
                Everything renders through Pixi - there is no DOM render target, and no component
                has a DOM twin. React DOM mounts one thing: the canvas `PixiApplicationRoot` owns.
  chat/         Chat bubble models.
  wired/        Wired element definitions - see [Wired](wired.md).
  sound/        The sound manager.
  client-modules/
                What a Turbo plugin adds to the client - see [Client modules](client-modules.md):
                the module runtime (the loader, the API a module is handed, plugin messages),
                `templates/` (template patches, windows defined as data) and `theme/` (the
                player's theme, live reload). No barrel: imported by path,
                `#base/client-modules/clientModuleLoader`. What only sends a packet or writes
                the store stays in `commands/client-modules`.
  preview/      The preview host's logic, which `views/preview` draws: the messages an admin
                panel posts, applying a draft, and the sample content the design window fills
                the stores with. No barrel: imported by path, `#base/preview/designSamples`.
  utils/        Pure helpers.
```

Every `index.ts` under `context/<feature>`, `hooks`, `handlers`, `commands`, `components`, `utils`,
`chat`, `wired` and `sound` is generated: run `node scripts/generate-barrels.ts`
(`yarn generate-barrels`) from `packages/nitro-react` after adding, moving or deleting a file
there, and never edit one by hand. `theme/index.ts` is curated by hand; `views/` has no barrels.

### Comments

A comment earns its place by saying something the code cannot. If deleting it loses nothing, delete it.

- Worth a comment: why something odd is done, a unit, what a special value means (`-1 for none`), an
  order or an owner that matters, a deliberate difference from Flash.
- Not worth one: what the next line does, the layout or the Flash method retold step by step, how the
  code used to be.
- A module gets a header of a line or a few when its name does not say enough. A port's header names
  its Flash class or layout once, as the word to search the reference for.
- Leave out obfuscated names (`unk_446a53`, `§_-iB§`) and build numbers: they mean nothing without that
  exact build. The exceptions are the names a check pairs a file by
  ([staying-in-step](staying-in-step.md)) and the packet marker ([packets](packets.md)).
- What a port leaves out goes on its own line, `Not ported: <what>.`, so a search finds every gap.

### Every file

- `.ts` unless the file contains JSX: stores, commands, selector and action hooks, and most other
  hooks are `.ts`.
- No `eslint-disable` (`nitro-react` has none); restructure instead.
- No `TODO`. Do the thing, or say what is missing in a `Not ported:` line ([Comments](#comments)).
- No copy-paste stubs and no dead code: a file nothing imports, or a slice that duplicates
  another under a different name, is deleted, not kept for later. `node tools/dead-code.mjs`
  reports a module nothing imports, an export nothing else names and a registered window nothing
  opens; CI runs it.

Lint enforces the style: 4-space indent, single quotes, `[ a, b ]` and `{ a, b }` spacing, a list
that breaks over lines with each item on its own line (`@stylistic/list-style`), trailing commas
on multiline, `simple-import-sort` with `#base/*` as its own group. Run `eslint --fix` rather
than hand-formatting.

The React Compiler is on. When a `react-hooks` rule fires, restructure: no impure calls at render
time (`performance.now()`, `Math.random()`, `new Date()` - use `useSyncExternalStore` or a hook
such as `useSecondsClock`), no synchronous `setState` inside an effect to "sync" props (adjust
during render instead, as `RoomBotSkillConfigurationWidget` does with `loadedFor`), no reading
`.current` during render.

Imports go through the aliases: `#base/context/<feature>` (never `#base/context`),
`#base/commands`, `#base/handlers`, `#base/hooks`, `#base/components`, `#base/theme`,
`#base/utils`, and `#base/views/...` by path.

### Stores (`context/<feature>`)

- **App-wide singletons**: every store except catalog and friends (`roomStore`, `userStore`,
  `systemStore`, `navigatorStore`, `inventoryStore`, `wiredStore`, ...). Read in React with
  `useXStore(x => x.field)`, one field per call - never select an object literal. Outside React
  use `xStore.getState()`.
- **Provider stores** (catalog, friends) are read with `useXStore(selector)` inside their
  provider; `useXStoreApi()` gives the raw store to handlers. The catalog has one store per
  catalogue type (`getCatalogStore`), made on first request and kept for the session; its
  provider only hands it out. The friend list's store is created with its window. Prefer a
  singleton: a store created with its window cannot remember what the window held when it
  reopens (the avatar editor's wardrobe).
- A store with more than one concern is composed of slices: `context/room/store/RoomBotsSlice.ts`
  declares its `State` and `Actions` types and exports `XSlice` (the two combined),
  `XSliceInitialState` and `createXSlice`. `RoomStore.setRoom` resets every slice from its
  initial state, so per-room data in a room slice is cleared for free. A single-concern store
  (`messengerStore`, `questsStore`) declares its state and actions in one file.
- **Actions** are exposed by `context/<feature>/actions/useXActions.ts`, which reads them off the
  store once and returns a constant object. Components take actions from there, not from a
  selector, so an action user never re-renders.
- **Selectors** with a name live in `context/<feature>/selectors/`, one hook per file, grouped
  by subdirectory. Add one when the same expression appears in three places.
- Constants that describe packet values (`BOT_SKILL_SETUP_CHAT = 2`) are exported from beside the
  slice that stores them.
- A slice whose actions a component calls exposes them through an action hook. A slice only
  commands and handlers write has none: they read its actions with `xStore.getState()`, and a
  hook nothing imports is dead code. An action a component needs that the hooks do not offer is
  added to the slice's hook (or a new `useRoom<Slice>Actions.ts`), not reached through
  `xStore.getState()` - that call belongs in handlers and commands only.
  `node tools/store-access.mjs` reports an action selected from a store and a `getState()` in a
  view or component; CI runs it.

### Packet handlers (`handlers/`)

One file per Flash message handler, named `register<Feature>Handlers.ts`, in the directory of the
store it mainly writes (`handlers/room`, `handlers/user`, `handlers/navigator`). The shape
(illustrative - `registerRoomInfostandHandlers` itself is simpler), with `on` and `subscribeAll`
from `handlers/packetSubscriptions.ts`:

```ts
/**
 * <What this covers and the Flash class it ports.>
 */
export const registerRoomInfostandHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { setBadges, setRelationships } = roomStore.getState();   // actions: stable, read once

    return subscribeAll(subscribe, [
        on(RoomReadyMessage, () => send(new GetHabboGroupBadgesComposer({}))),

        on(HabboUserBadgesMessage, (data) => {
            const room = getRoom();                                // state: read when the packet lands
            if (!room) return;

            setBadges(data.userId, data.selectedBadges);
        }),
    ]);
};
```

Rules:

- Destructure **actions** once at registration; read **state** through `xStore.getState()`
  inside the listener - `getRoom()` from `#base/context/room` for the room itself. Packets
  arrive in batches with no render between them, so anything captured at registration is a
  packet behind.
- The listener parameter is `data`. A single call may be an expression body, without
  parentheses (`data => setBadges(data.userId, data.selectedBadges)`); anything else is a block,
  which takes them (`(data) => { ... }`) - `@stylistic/arrow-parens` enforces both.
- The handler that consumes an answer also sends the request
  (`on(UserObjectMessage, () => send(new GetIgnoredUsersComposer({})))`).
- A listener whose work shares helpers, timers or store reads with its feature's commands hands
  the packet to an `on<Message>` function in that commands file, named after the Flash method it
  ports (`on(QuestMessage, data => onQuestMessage(data.quest))`); one that shares nothing stays
  inline. In `commands/`, `on*` means only that: what a packet sets off, or a room engine event a
  hook passes on (`onObjectPlacedInRoom`). A function the UI calls is named for what it does
  (`pressTradingAccept`, `followCatalogPageLink`), and one that adds a listener and returns its
  removal is `subscribe<What>` (`subscribePluginMessage`).
- Register the file in `handlers/registerHandlers.ts` (the barrel is generated). Only a handler
  that writes a provider store registers from that store's window, with `useRegisterHandlers`
  (the catalogue's, from `CatalogComponent` and `CatalogBuildersClubComponent`, each for its
  own store).
- Something that is not a packet listener (a store subscription bridging into the renderer)
  still returns its unsubscribe and is named `bridge<What>` after what it does
  (`bridgeRecyclerRoomSession`), not `*Handlers`.
- No React in `handlers/`. If a listener needs a value React owns, the value belongs in a store.
- A registered incoming packet nobody subscribes to is parsed and dropped, so its feature
  silently does nothing. Finishing a packet in `nitro-packets` is half the job; the other half is
  the listener, or a `known.HANDLERS_UNHANDLED` entry naming what it waits for (`handlers.py`
  checks it; see [Staying in step](staying-in-step.md)).

### Hooks (`hooks/`)

- Room engine events (`RoomWidgetUpdateRoomObjectEvent`, `RoomObjectWidgetRequestEvent`) are
  subscribed with `useRoomEventDispatcher(TYPE, handler)`; the hook keeps the latest handler in a
  ref, so pass a fresh closure and do not memoise it. Hooks that handle those events are named
  `useRoom<Thing>Handler`; the `Handler` suffix means engine events here, packets in `handlers/`.
  Those for the room objects' own events (`useRoomEventHandler`, `useRoomWidgetRequestHandler`,
  `useRoomFurnitureActionHandler`, ...) return `handle*` functions instead, and
  `components/room/RoomEventHandler.ts` - Flash's `RoomObjectEventHandler` - is the one place
  that subscribes them.
- A hook that only binds a command to the socket or fixes one argument of a generic hook is not
  worth a file: call `goToRoom(send, id)` or `useWindowVisibility('catalog')` at the use site.
- Hooks that derive a view model (`useRoomUserData` -> `AvatarInfo`) return one typed object with
  every flag the views need computed, so views stay free of permission logic.
- Data a window carries when it opens travels as **window params**:
  `showWindow('catalog', { pageName })`, consumed by a `use<Window><Thing>Request` hook shaped like
  `useCatalogPageRequest` (act when the data is ready, then clear the param). Register the param
  type in `context/system/store/WindowRegistry.ts`. In-client links (`catalog/open/pets`) go
  through `openClientLink` in `commands/system/clientLinkCommands.ts`, which maps them onto this.

### Components and views

Two shapes, by what is being built:

- **Room widgets** (`components/room/widgets/<widget>/<Name>Widget.tsx` +
  `views/room-widgets/<widget>/<Name>View.tsx`): the component is mounted by `RoomWidgets` - a
  furniture widget through `components/room/widgets/furniture/furnitureWidgetRegistry.ts`, keyed
  by the `RoomObjectWidgetRequestEvent` that opens it - reads stores, hooks and the socket, works
  out permissions and callbacks, and renders the view with props. The view is props and theme
  components. The Flash gating rule lives in the component, with the Flash method named in a
  comment.
- **Windows** (`views/<window>/<Name>View.tsx`, mounted by
  `components/<window>/<Name>Component.tsx`): the component decides visibility (and holds the
  provider for a provider store); the view owns its wiring, as `NavigatorView` and `CatalogView`
  do. A catalogue page draws the widgets its layout names through
  `views/catalog/page/CatalogPageRegistry.ts` and `views/catalog/page/widgets/*WidgetView.tsx`.

In either shape a view may read stores through selector and action hooks, translate with
`useTranslation`, and send packets through `commands`; it never calls `xStore.getState()` and
never registers packet handlers.

Naming: `*Widget` for a room widget's component, `*Component` for a window's mount, `*View` for
a view. Sub-views of a window (`FriendListFace`, `AvatarEditorWardrobe`) carry the window's name as
a prefix. Nothing carries a `Pixi` or `Dom` suffix (a name like `BoxPixi` used to mean it had a
DOM twin); `Pixi` in a name is the library (`PixiApplicationRoot`, `usePixiTexture`, the
`Container as PixiContainer` alias), never a target.

A `.tsx` module exports components only. A function or hook that another file imports goes into a
`.ts` module of its own beside it (`views/moderation/chatlogItems.ts`, `userInfoBindings.ts`), or
into `commands`, `utils` or `hooks` when it is not the view's own. Exported constants are allowed.
Vite's Fast Refresh cannot hot-swap a module that also exports something else: each save logs
`hmr invalidate ... Could not Fast Refresh ("<name>" export is incompatible)` and re-runs the
module's importers, losing their state. `react-refresh/only-export-components` warns on it, which
counts as a new warning at the verification gate.

- Text goes through `ThemeText` with a `textStyle` key (see [text rendering](text.md)); tooltips
  through `Region`. `Frame` needs an explicit `layout.height`, or its content is clipped. A
  `CheckBox` and its label are siblings in a row `Box`, not nested.
- A pointer only reaches a child inside its parent's laid-out box: the event boundary prunes
  children outside a container's `hitArea`. A list, menu or sub menu that reaches past the thing
  that opened it - or past a window, which clips its content anyway - is a `FloatingPopup` (the
  window layer, whole-area hit testing, `onOutsideClick`), placed with `getGlobalRect(anchor)`.
  An absolutely positioned child of a small box draws but answers only where it overlaps the box.
  So does a window dragged out of the box that placed it: that box is `pointerTransparent` (see
  [porting gotchas](porting-gotchas.md), "A dragged window leaves its box").
- **DOM coordinates are not stage coordinates.** The canvas draws in the screen's own pixels at a
  whole resolution, so at 125% or 150% Windows scaling a stage pixel is smaller than a CSS pixel.
  Use a Pixi event's `global`; convert a native event's `clientX` / `clientY` (or a delta of them)
  with `ClientToStage` / `ClientPointToStage`, and take the screen's size from `GetDesktopSize`
  or `useViewportSize`, never `window.innerWidth` / `innerHeight`. In a render body use
  `useViewportSize`: the React Compiler caches a `GetDesktopSize()` call there, so the component
  keeps the size it first rendered at. `GetDesktopSize` is for handlers, effects and a `useState`
  initialiser that wants the size at open.
- A passive `Box` is still a hit *target*: `EventBoundary.hitTestFn` reports a hit for any
  container carrying a `hitArea`, in the mode inherited from the nearest interactive ancestor,
  not the container's own. So a box covering a sibling swallows that sibling's presses (a frame's
  `_CONTENT` over the header stopped the avatar editor being dragged). A window Flash never makes
  a mouse target (no `input_event_processor`; it builds its candidates with
  `groupParameterFilteredChildrenUnderPoint`) is `pointerTransparent`, which drops the `hitArea`
  and lets the press through to what is drawn beneath.
- **Every window clips its children.** `WindowModel._clipping` is `true` and `WindowController`
  extends it, so the default is on; `WindowRenderer` intersects each child against the parent's
  rectangle and clamps a negative offset to 0. The client's layouts write `clipping="false"` 165
  times - always on a feature's own container, never on a frame's content area. Do not read
  `WindowParser`'s `param1.clipping !== true`, the serialiser's "omit the default" test, as the
  runtime default, or every frame's content moves.
- **Yoga resolves an edge by specificity, not by order**: `Left` beats `Horizontal` beats `All`,
  and `@pixi/layout`'s `applyStyle` walks the style object calling one setter per key. So
  `{ ...config.layout, ...layout }` does not let a caller's `padding: 0` clear a variant's
  `paddingLeft: 8` - both reach Yoga and the longhand wins. Merge through `expandSides`, which
  expands the `padding` / `margin` / `inset` shorthands first so the later layer wins.
- **Insets alone do not size a leaf.** `@pixi/layout` defaults a leaf's size to `intrinsic` - its
  texture's own - so `left/top/right/bottom` on a `BackgroundLayer`, a nine-slice or the clipping
  `Graphics` leaves it at the sheet's size wherever the box is (a 1x1 mask hid a whole frame).
  Put the insets on a plain container and let the art fill it (`FillLayout`), or state the size.
- A drop menu is the theme's `Dropmenu`: `caption`, `options` (each with its own `onSelect`,
  `keepOpen` for an entry that lists more). It opens Flash's expanded view over itself, fits it on
  the screen and scrolls it (`placeExpandedDropmenu`), and closes on a pick or an outside press.
  Its width comes from its `layout` (a size, or a fill), never from its caption: a caption longer
  than the menu runs over the arrow and is cut 6 px from the menu's right edge, as Flash cuts the
  title label. The open list still grows to its widest entry. Wrap it for a feature
  (`WiredDropdown`); do not build another list popup.
- A drop menu with sub menus is the theme's `HierarchicalDropdown` (in a wired dialog,
  `WiredHierarchicalDropdown`): a tree of `HierarchicalOption`s, where an option with `children`
  opens a column beside its row. Use it only where Habbo does, which is the variable FX editor.
- A window Flash builds on its upper desktop (`buildFromXML(xml, 2)`: alerts, purchase confirmations,
  the doorbell, the room password) has `onTop` on its `Frame` (in `useTemplateFrame`'s options for a
  template): it stays over every window without it, whichever was pressed last, and under menus and
  modal dialogs.
- A `:word` the client runs itself goes into `chatInputClientCommands.ts` too, with the rights it
  needs, so that the chat input offers it; one left out is named in
  `test/chat/chatInputClientCommands.test.ts`, which fails on a command in neither.
- Every `Frame` stays unrendered until its size and position settle (`useRevealWhenSettled`), so
  a window never flashes small in a corner first. Content that keeps changing still shows after
  12 frames.
- Compare enums with `Number(a) === Number(b)` or against the enum constant; string enums and
  numeric packet fields do not line up otherwise.
- Never destroy a Pixi texture before React has committed the element that replaces it.
- Config flags (`useConfigBoolean('infostand.motto.change.enabled')`) gate features the way the
  Flash `getBoolean(...)` / `getProperty(...)` calls did, with Flash's key - never a new name
  (`badge.leaderboard.enabled` hid a badge rank Flash shows unconditionally). Flash reads them from
  the hotel's `external_variables`, which the development page loads as its whole config
  (`index.html`'s `nitro.config.url`, `https://nitrodev.co/gamedata/external_variables/0`);
  `public/config/nitro-config.json` carries every key the hotel sets and the port reads, with the
  hotel's value. A key missing from both is silently Flash's default
  (`wired.menu.enabled` kept the wired menu off in the user's own room). Read a flag with
  `useConfigBoolean` (`configBoolean` outside React), never `=== true`, which reads a hotel's `"1"`
  or `"true"` as off; like `getBoolean` it is false for an unset key unless given a `fallback`.
  `config_keys.py` checks all of it.
