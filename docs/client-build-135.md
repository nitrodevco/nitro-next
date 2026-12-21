# Following client build 135

What Habbo's JavaScript client build 135 (`135_classic-js-cc5088ed76e4`, exported 2026-12-05) changes
over build 128, and where the port stands with it. The protocol (`FLASH34`), the hello's feature
list, the wire format, the launcher's host API (`hostApiVersion` 1) and the message registry's set of
events and composers are unchanged: only the header ids are renumbered, as every build. Build 135 is
kept at `scripts/prev-135`, with build 128 at `scripts/prev-128` to diff against (see
[Habbo reference code](development.md#habbo-reference-code)); `scripts/habbo-js` is now build 147,
which keeps the class names below except where [client build 136](client-build-136.md),
[client build 137](client-build-137.md) and [client build 140](client-build-140.md) say otherwise. What build 128 changed over build 116 is in [client build 128](client-build-128.md).

Most of the build is the JavaScript port's own housekeeping: field and constructor order fixes,
listeners attached once, the WebGPU and Canvas 2D fallbacks. What a page can see is small: a chooser
row tints its object in the room, and the user infostand's worn collectibles move into a footer.

## The templates images.nitrodev.co serves

Build 133's templates (`133_classic-js-952ce67aa31a`, a release between 128 and 135 with no export
here) went up on 2026-12-06 at 03:49 GMT, and build 136's replaced them on 2026-12-10; see
[client build 128](client-build-128.md#the-templates-imagesnitrodevco-serves) for how to read a
bundle's release and the four-hour cache. Build 133's bundles already carry build 135's layouts:
`user_view`'s collectible footer, `icon_nft_small`, the new `icon_ltd`, `own_avatar_menu`'s club icons
and `collectible_view`'s scrolling info tab are byte for byte build 135's. Against build 128, build 135
changes no other bundled layout.

## Followed

Class names are build 135's under `scripts/prev-135/habbo-js`.

### Chooser rows highlight their object

- The furni chooser's and the user chooser's tables (`FurniView_2`, `UsersView`, through
  `TableView.onRowHoveredCallback`) and the furni area menu (`_unmatched/UnknownClass_2b0901`'s
  `unk_2b6b64` and `_disposed3`) report the row under the pointer to `RoomDesktop.unk_6d2c5e`, which
  `ChooserWidgetBase.registerUpdateEvents2` points at. One chooser holds the highlight at a time: a
  row of another takes it over and the previous holder takes its own hover off its row; a chooser
  that lets go of a row it does not hold changes nothing. The stage losing the pointer
  (`MOUSE_LEAVE`, `pointerCancel`) lets it go.
- `RoomEngine.unk_5f0bea` hands the object to the canvas (`RoomSpriteCanvas.unk_8a41b3`, in
  `room/renderer/utils/UnknownSprite_3dc96e.js`). From the next frame its sprites are drawn through
  a colour matrix that adds 39 red, 152 green and 117 blue (`unk_f569ba`). A user's or a bot's
  avatar sprites alone are tinted, at 0.8 alpha. A visualization's additional sprites and sprites
  with any blend but normal are left as they are. An object removed from the canvas drops the
  highlight.
- `TableView`: a row is hovered on `WME_MOVE` too, its cells passing their moves on
  (`TableCellView`); it is let go only when the pointer goes to a window outside it
  (`windowIsChild`). The table lets the hovered row go when the list scrolls, when the row moves to
  another index and when its view is recycled out of the visible range. The area menu's rows turn
  `0xFF4E6470` while hovered and let go on a click or the list's scroll; any row leaving the room
  lets go of the menu's highlight first.
- Port: nitro-renderer's `RoomSpriteCanvas.setHighlightedObject` (`IRoomRenderingCanvas`) and
  `SortableSprite.additional`; nitro-react's `RoomChooserSlice.chooserHighlight`,
  `roomChooserCommands`' `hoverChooserRow` and `clearChooserHighlight`, `TableView`'s `hoveredId`,
  the chooser views and widgets, and `RoomCanvas` (the canvas element's `pointerleave` and the
  window's `pointercancel`); nitro-theme's `onPointerMove` on a `Region` and a template binding,
  and a scrolled list's `onScroll`. Not Flash's: closing the furni or user chooser takes its
  highlight off; build 135 leaves the tint on until the next hover.

### Worn collectibles in a footer

- `_unmatched/UnknownClass_16f02a.update`: `collectible_footer`, a strip under the avatar, shows
  with either badge. With it, `portrait_background` ends where the footer starts and
  `avatar_image_profile_link` above it; both badges stand side by side from the NFT badge's layout
  `x`, and one alone is centred in the footer. The NFT badge draws `icon_nft_small` and no longer
  shows its token (`nft_serial` is gone); the token is on its card.
- The cards (`unk_c97dfe`) centre the name and serial and the icon in the card's height, the card
  at least 10 higher than its two texts.
- A click pins the cards only when they opened, as `useInfostandWornCollectibleCards` already did.
- Port: `InfostandUserView`, `InfostandWornCollectibleCardsView`; `utils/wornCollectibles.ts`
  loses `wornNftSerialCaption`.

## Already in the port

- **The own avatar menu's club icons** (`ButtonMenuView.showButton` only ever shows `icon_vip`; the
  layout carries `icon_vip` and `icon_hc` itself): `useButtonMenu` never bound `icon_vip`.
- **Extending a room ad** (`HabboCatalog.openRoomAdCatalogPageInExtendedMode`, which build 128's
  JavaScript lacked, and the purchase going out as a new ad once the running one has expired):
  `catalogRoomAdCommands`, from the AS3.
- **The minting tab hears the furni inventory arrive** (`HABBO_INVENTORY_CATEGORY_INITIALIZED`,
  which build 128's `CollectiblesController` never subscribed to): `bridgeCollectiblesInventoryAndPurse`.
- **Pitched sounds play at their decoded rate** (`HabboSoundWithPitch` passes the sample's rate to
  `Sound`): `HabboSoundWithPitch` gives each buffer its own rate.
- **The collectibles info tab** scrolls its texts and illustration (`info_scroll`): drawn from the
  served layout, which `CollectiblesInfoTab` binds by the same names.

## Not followed

- The Canvas 2D renderer fallback and its settings texts (`memenu.settings.graphics.active.canvas`,
  `memenu.settings.graphics.fallback.webgpu`; `AvatarImage`'s canvas path): the port has no
  renderer chooser and renders through Pixi's own backend choice.
- `RoomEventInfoCtrl` attaching its toolbar extension once, the collectible renderers'
  `updateVisuals2`, `HabboConfigurationManager.parseConfiguration`'s new argument and the trax
  worklet's rebuild: the JavaScript port's own structure, with nothing a page sees.
