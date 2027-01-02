# Refactoring

Rules that finished refactors of `nitro-react` set and
[Client code conventions](client-conventions.md) does not state, and what is still open. Paths are
under `packages/nitro-react/src` unless they name another package. Give a new open item its
evidence, the change and its size (S, M, L), and re-check the evidence before work starts. When it
lands, add the rule it set, if any, and drop the item; git history keeps the details.

## Open

- **Not checked live** after their refactors: the group forum (open one and look for React's
  warning about a store write during render), wired forms keeping a saved source type their picker
  does not offer, the chat NUX reminder, NFT outfits and the collectibles windows.

## Rules

- Write a ref to the latest handler or value as nitro-theme's `useLatest(value)`, which writes it
  in a layout effect, not `useRef` plus an effect - a room frame, ticker tick or Pixi event between
  a commit and its passive effects would call the previous render's handler.
- Place a node over a room object with `hooks/room/useRoomFramePlacement.ts`, as
  `ScaledRoomOverlay` and `useRoomObjectBubblePlacement` do.
- A hook that reads `roomObject.model` while rendering takes
  `hooks/room/useRoomObjectModelVersion.ts`'s version, or nothing re-renders it when the model
  changes and the React Compiler keeps the stale value.
- A drag that listens on `window` uses `hooks/useWindowPointerDrag.ts` (listeners, cleanup,
  `pointercancel`, pointer id), and a slider knob `hooks/useSliderKnobDrag.ts`, with its
  `SLIDER_KNOB_BINDING` on a template's `slider_button`, which the theme would drag as well; the
  floor plan bars pick by absolute place, not a knob, so they keep `useFloorPlanSliderDrag`.
- Feature state lives in a store slice, not module variables, so the store's reset clears it (the
  group forum controller's fields are `GroupForumSlice.forumSession`).
- Project a chat location with `chat/chatScreenPoint.ts` (Flash's
  `HabboFreeFlowChat.getScreenPointFromRoomLocation`, with the flip).
  `VariableLeaderboardLocationProjector` stays its own: it ports WIN63's projector, which measures
  differently and already flips.
- Wired forms keep a saved source type their picker does not offer, as Flash does - see
  [Wired](wired.md#a-source-type-the-picker-does-not-offer).
- A view's clock is `hooks/useClock.ts` (epoch or monotonic, one shared interval per period, paused
  for a view that runs it only while shown), not its own `setInterval`.
- The pet figure string comes from nitro-renderer's `petImageValue`; its callers' directions differ
  by unit (degrees, eighths), not by mistake.
- Hex colour, clamp and two-digit text use nitro-theme's `toCssHexColor`, `clamp` (re-exported as
  `utils/clamp`) and `twoDigits`. The dimmer's colour text is upper case, so not that helper, and
  each furni-name lookup keeps its Flash class's fallback (`FurniChooserWidgetHandler` starts from
  the object's type, the infostand from nothing).
- The room cameras share `components/room/useRoomViewfinder.ts`.
- A wired element with no input is `noInputElement(holder, code)` (`WiredElement.ts`), still one
  file per element class.
- Read a number the loaded layout holds with `findTemplateChild`, not a constant (`AvatarEditor`,
  `ToolbarView`).
- A large view keeps its logic in hooks beside it (`useChatInputCompletion`, `useProductPreview`,
  `useAvatarEditorSave`, ...), and a feature with many commands splits them by section
  (`collectibles*Commands.ts`).
- `client-modules/` has no barrel because `commands/` and it import each other: by path, neither
  loads the other's whole tree half-way round. `theme/` only reads through it (`useTemplate`,
  `TemplateWindow`).
- A module with state is split around the state: its lists in one module that only reads, sets and
  notifies (`client-modules/templates/patches/templatePatchStore.ts`), what was noted while drawing
  in another (`templatePatchRecords.ts`), and the parts importing those one way - no part imports
  the entry (`templatePatches.ts`, which adds) except the patch files, which add through it.
- nitro-theme's template code is one module per part, beside its two entry points
  (`packages/nitro-theme/src/template`). `templateLayout.ts` builds and lays out the windows, and
  each Flash window class is a file of `layout/` (`LayoutWindow`, `ListWindow`, `GridWindow`,
  `ScrollableWindow`, ...), made by `createLayoutWindow`; a composite window is handed that factory
  rather than importing it, so no module of `layout/` imports the one that imports it.
  `TemplateView.tsx` is the component, `view/ElementView.tsx` one element and its subtree, and a
  window type's face is a `TemplateFace` in `view/faces/`, registered by tag in one of its records
  (`BUTTON_FACES`, `TEXT_FACES`, ...) - a new type adds a face there, not a `case`. A component has
  a file of its own (the lint's fast-refresh rule), and `layout/` keeps its type-only imports as
  `import type`.
- The chat definitions (`ChatStyleDefinitions`, `ChatConstants`, `ChatMarkup`, `ChatTabLayout`,
  `ChatBubbleText`) and a bubble's layout (`ChatBubbleLayout`: `computeChatBubbleLayout`, and the
  `ChatStyleParts` that nitro-react's `ChatStyle` extends) are nitro-theme's `src/chat`. So is a
  speaker's face (`ChatHead`: `renderChatHead`, and `renderChatPetFace` for a pet's, cut to what is drawn
  and reduced only where a bubble would cut half of it); any other picture of a pet is nitro-renderer's
  `renderPetFigureTexture`. Who keeps a render, and for how long, stays with the caller. A pet still
  downloading answers a placeholder: pass a `listener`.
- A window layout is read in one place, nitro-theme's `template/layoutToTemplate.ts`, for the client and
  Nitro Studio's template editor: the editor keeps the XML tree (`LayoutXmlNode`) and draws it through
  `layoutNodeToTemplate`, so it shows what the client builds. The content areas of its frames and bubbles
  come from the Studio's server (`LayoutTemplates.cs`). `layoutToTemplate.ts` and `templateData.ts` import
  nothing at run time.
- Nitro Studio's chat bubble page draws with nitro-theme's chat modules and loads neither Pixi nor the
  room engine, so it imports them by file (`@nitrodevco/nitro-theme/chat/ChatBubbleCanvas`,
  `ChatBubbleLayout`, `ChatConstants`, `ChatStyleDefinitions`; never `ChatHead` or the `chat` index, which need the
  renderer), and those import nothing from `pixi.js`, nitro-api's index
  or `font/flash-text`'s: one enum from nitro-api's index took the page from 0.7 to 2.2 MB, which no
  typecheck shows. What needs them has a module beside (`ChatBubbleText`, `ChatBubbleWidthSetting`).
- Nitro Studio's animation timeline and particle gallery run nitro-renderer's `AnimationData` with its
  frame and sequence classes, and `FurnitureParticleSystemEmitter`, on the same terms
  (`@nitrodevco/nitro-renderer/visualization/...`): those import types, each other and `Vector3d` by file.
- A test lives in the `test/` of the package it tests, in its feature's folder, whatever it needs. One
  that needs no stubs is a `.test.ts` that imports the module, and is typechecked. One that does is a
  `.test.mjs` that loads the TypeScript through `tools/load-source.mjs` (esbuild), by its path from
  `packages/`: `loadSource` for one module and its stubs, `createLoader` for a module and the real
  sources it imports. Some run its `transpile`d output in a context of their own: lazily built stubs,
  methods lifted out of a class, a source rewritten before it runs. `tools/test` has the tests of the
  tools and of the patched Pixi. `yarn test` (`tools/run-tests.mjs`), which CI runs, runs them all,
  Nitro Studio's aside.
- nitro-react's tests are typechecked by its `typecheck` script (and CI) through
  `test/tsconfig.json`: `composite` off, so the sources they import need no listing, and `node`
  types beside `vite/client`, which the app's own program leaves out.

Left as they are, on purpose:

- The copies of the current room id in moderation (`currentFlatId`), `roomStore` and the room
  directory: their timings differ in Flash too.
- `useChatAvatarHead`'s cache: a bounded LRU (64) of head-only, chat-direction renders that the
  theme's per-mount texture does not keep across bubbles.
- `TableView` highlights: each `TextCell` fades on its own timer, as Flash's cells do, and only a
  highlighted cell runs one.
- The wired variable-picker block: identical only in `HasVariable` and `RemoveVariable`.
