# Following client build 116

Where the port of Habbo's JavaScript client build 116 (`116_classic-js-0466043546d4`, protocol
`FLASH34`) stands, and how to pick the rest up. None of it is in the AS3: build 116 is kept at
`scripts/prev-116`, with build 110 at `scripts/prev-110` to diff against (see
[Habbo reference code](development.md#habbo-reference-code)). `scripts/habbo-js` is now build 147,
which carries every class name below over except where [client build 128](client-build-128.md),
[client build 135](client-build-135.md), [client build 136](client-build-136.md),
[client build 137](client-build-137.md) and [client build 140](client-build-140.md) say otherwise. The templates images.nitrodev.co serves,
which turbo-admin builds, are newer than build 116 (build 147's on 2026-12-21), so a layout's new
controls are drawn whether or not their feature is ported.

## How a feature is ported

Each feature so far went the same way, and the remaining ones should:

1. **Read the build.** Diff the classes of the feature between the previous build's tree
   (`scripts/prev-145/habbo-js` for build 147) and `scripts/habbo-js`. A new class has a placeholder name (`UnknownClass_865deb`,
   `UnknownMessageEvent_11f9f7`); the message registry is
   `com/sulake/habbo/communication/ObfClass_a2f.js`, where a new event or composer shows as a name
   the previous build's registry lacks. The header ids there are renumbered every build:
   reference only.
2. **Write one wire spec** for both sides: every changed layout field by field, every new packet
   with its header, and the behaviour the client shows. Both repositories are then written from it.
3. **Headers.** A packet a newer client adds gets an id from the block the port and Turbo share
   for newer-client packets, 7700-7799, the same id in both directions' maps on both sides. Used so
   far: 7700-7702 (pets), 7710 (teleport relink), 7720-7721 (inventory by room), 7730-7732 (paid
   name change), 7740-7744 (private marketplace), 7745 (its recall all, build 128: outgoing only,
   answered by 7744), 7750 (drag to turn), 7760-7767 (groups window and invitations),
   7770-7775 (wired windows), 7780-7782 (cinematic camera, wired samples), 7785 (wired context
   menus), 7786 (keyboard layout). Earlier blocks: 7200, 7500, 7550, 7600.
4. **Layouts that change.** A layout that differs from the plain revision's is read only for a
   feature the hello announced: see [packets](packets.md#layouts-a-client-asks-for). Add the name to
   `PORTED` in `nitro-packets/src/ClientCapabilities.ts` with its parsers, give
   `tools/client-capabilities.test.mjs` both layouts, and register a feature serializer in Turbo
   (`docs/client-features.md` there).
5. **Records.** `scripts/drift/known.py`: `PACKETS_NOT_IN_TOOL` for new headers, `WIRE_DIFFERENCES`
   for a parser that reads differently from the tool, `HANDLERS_PORT_ONLY` for a new listener,
   `REFERENCE_BUILD_SKEW` for the layout (`FOLLOWS_BUNDLE` once a view binds its additions). Then
   this page and [feature gaps](feature-gaps.md).
6. **Check it.** The gates, then the client: a view that only needs data can be checked by putting
   the data into its store from the page, but that does not prove the exchange.

**Announcing a feature is a contract with the running server.** The hosted configuration names
build 116's five features in `client.capabilities`, so each of them is announced from the moment it
is in `PORTED`. Build 137's `trax_playlist_machine_id` is not in it yet (checked 2026-12-17).
A Turbo without that feature's layout then sends the plain one and the packet misparses: with
`avatar_collectibles` ported and an older Turbo running, the own avatar never appears in a room.
Restart Turbo with the matching change before loading the client, or keep the configuration to the
names the running server honours.

## Done

| Feature | Hello feature | Nitro | Turbo |
|---|---|---|---|
| The hello's feature list | - | `7b16f94b0` | `b65e578c` |
| Room dimmer: keep furniture lights unchanged, hex colour | `room_dimmer_lights` | `7b16f94b0` | `b65e578c` |
| Background toner hex colour, other settings layout, "Click through avatars", marketplace offer row | - | `7b16f94b0` | - |
| Friends-only rooms (door mode 7) | - | `7b16f94b0` | `b65e578c` |
| Pet rename, pet locations in the inventory, pet retirement | `pet_inventory_locations` | `af6ffe43e` | `b65e578c` |
| Furni inventory sort menu; alerts and confirmations grow with their text | - | `af6ffe43e` | - |
| Worn collectibles | `avatar_collectibles` | `a4ad1eeb2` | `94f22d61` |
| Teleport relink | - | `a4ad1eeb2` | `94f22d61` |
| Inventory by room (the `furni_by_room` tab) | - | `de679864d` | `5f17af28` |
| Paid name change, and the profile's change name link | `paid_name_change` | `5b76193b1` | `27e18dd3` |
| Marketplace: the search's offer source, the configuration's tail and offer type 5 read, the private marketplace (its two pages, received and sent lists, buy and take back, the private make offer), the public price line's currency | `private_marketplace_offers` | `9c8d12a35` | `4b57d949` |
| Room desktop: the furni area menu (a right click lists the furni under the cursor) and the drag that turns the own avatar | - | `d449da2ec` | `3e002a81` |
| Variable FX: the drop-down with sub menus for the style and the icon, the Christmas icons and styles, the ranch icons for everyone | - | `9eb0a89f5` | `b6ee1316` |

Not verified for any of it: a real exchange with a Turbo restarted on these commits. The views were
checked in the client with data put into their stores; the server side by Turbo's own tests.

Known shortfalls in what is done:

- **Variable FX.** Turbo saves and sends the Christmas icons, status bar styles 22 and 23 and boss
  bar style 2 only from its matching change on; an older one refuses the status bar styles. Build
  116 has no gate on a campaign's icons, so the AS3's `wired.variablefx.campaign.icons.enabled` is
  gone. The art comes with the `habbo-room-object-visualization-lib` bundle images.nitrodev.co
  serves, the texts with the hotel's.
- **Worn collectibles.** Turbo has no NFT avatars, so the NFT avatar id is always empty. Clothing
  granted without a furni (an admin grant, an import) has no number. Turbo's migration
  `AddFigureSetSerialNumbers` applies on its next start.
- **Teleport relink.** Refused while a former partner is kept inside another furni (a wired chest,
  a present, a jukebox). A far partner's release is a one-way tell: one lost to a server stop leaves
  that half pointing one way until it is relinked. The button needs `canrelink` in the furnidata
  the hotel serves (`https://nitrodev.co/gamedata/furnidata_json/0`, where 59 items have it); Turbo's
  generated furnidata writes it, an imported one does not.
- **Pet rename.** Works from the room the player is in and from the inventory, not for a pet
  standing in another room (the client cannot ask for that). The rule against renaming a dead
  monsterplant is enforced only in rooms.
- **Pet retirement.** The amount the client shows is taken as a charge
  (`Turbo:Inventory:PetRetirementCreditsPrice`, default 0); whether Habbo charges or pays it cannot
  be told from the client.
- **Inventory by room.** The tab exists only with `enable_furni_by_room_fetching` (build 116's
  `HabboInventory.unk_ff87c0`), which the hotel's variables
  (`https://nitrodev.co/gamedata/external_variables/0`, the development page's config) set, so the
  development page offers the tab; `public/config/nitro-config.json` carries it too, as it mirrors
  the hotel's variables, and `?enable_furni_by_room_fetching=false` turns it off for one visit. A request
  the socket could not send is not marked failed, because the port's `send` reports nothing; only a
  refresh after a pick-up that goes unanswered twice is. The filters start over when the inventory
  opens (build 116 keeps them for the session). A room description longer than two lines draws over
  the owner line, because the theme cuts an auto-sized text only sideways, not at its `height_max`
  (31 bundled texts have that shape). Selecting a room asks for its guest room data, which the room
  data handler applies to the room the user is in, as Flash's `RoomDataHandler` and build 116 do
  for any answer that does not forward. Turbo has no frozen rooms (door mode 6). The rows are
  counted by Turbo from its furniture rows, at most `Turbo:Inventory:FurniByRoomMaxRooms` (500)
  rooms; a room hiding its owner names none unless it is the player's.
- **Paid name change.** `paid_name_change` changes no layout: it says the client has the window,
  and a Turbo that has it sends the offer and the reserved names with the user object, which the
  client never asks for. Announcing it to a server without it is harmless: no offer comes, and the
  window says changes are unavailable. The window opens with or without an offer (the own
  profile's `change_own_name`, `avatareditor/namechange`); the avatar editor's link opens it only
  with one, and shown by `premium.name.change.enabled` alone it does nothing, as build 116's older
  `AvatarEditorNameChangeView` has no layout in its bundle. The message a window leaves stays for
  its next opening, as build 116 keeps it. A request the socket could not send is taken as sent.
  A success sends `InfoRetrieve`, so every `UserObject` listener runs its login requests again, as
  build 116's own do (the navigator's, the friend list's). `register.name.min_length` and
  `max_length` (3, 15) are not in `nitro-config.json`. Turbo's side: the price, the wait and the
  reserved names limit are `Turbo:Players:NameChange`, a ban is the missing `name.change` node, and
  a player already in a room keeps seeing their furni's old owner name until they enter again.
- **Private marketplace.** `private_marketplace_offers` changes no layout: type 5 is read by its
  value and the private packets are asked for only by the port. The pages are the client's own (-2
  "Private for me", -3 "My private offers"), put beside `marketplace_offers` in the normal
  catalogue's index and shown whatever the server supports; one without private offers leaves them
  on "Could not load offers. Try Refresh." after 15 s. A request the socket could not send is taken
  as sent, so `catalog.marketplace.private.send_failed` never shows. A recipient is any friend in
  the friend list as the window opened; Turbo refuses anyone else (result 7), whatever their client
  can show. The rows' width is read before the rows go in, which the bundled 17 px scrollbar leaves
  at 340 either way. Emerald offers are read only: a type-5 row shows its price in Emeralds but no
  name or icon, and buying it would take the credit route. Turbo's side: private offers never
  expire, are in no public search, list or price, and "Collectibles" in the search's Type filter
  are the limited editions, as Turbo has no NFT offers.
- **Furni area menu and drag to turn.** Neither changes a layout, so neither has a hello feature: a
  server without TurnTo (7750) drops the turn, and the avatar stays turned on the client until the
  server next updates it. Turbo now writes the sit status as Habbo does, `sit <h> 1` on the floor
  and `sit <h> 0` on a seat, so the own avatar menu's Stand button and the drag that turns a floor
  sitter both work against it; an older Turbo wrote `sit <h>` alone, which reads as a seat. Both
  `overlapping.furni.selector.*` keys are read with unset as on, as build 116 reads them;
  `nitro-config.json` sets neither. The hit test takes the point the room's mouse events are tested
  at, in whole canvas pixels, where build 116 tests the unrounded point. A poster's row shows the
  placeholder: build 116 asks for a wall icon with the object's `furniture_extras`, which a poster
  in a room does not have, and the icon host has no plain `poster_icon.png`. Build 116 starts no
  turn in a game session, which this client has none of. The menu floats over every window, and only
  a press on the room closes it, as in build 116. Pixi hands its `rightclick` listeners an event
  still typed `click`, so the room took every right click for a click (it walked and selected) until
  now; `RoomCanvas` tells them apart by the button. A right click that opens no menu still goes on
  to the room and the client modules (`api.room.onUnhandledPointer`), where build 116 passes none
  on. Only a press of the main button starts a turn (Flash's `WME_DOWN`), though the room still
  hears another button's press, as before.
- **The user update's extra integer** is read and written under `avatar_collectibles` by
  assumption: nothing in the client says which feature it belongs to.

## Left to port

The class names are build 116's placeholders under `scripts/prev-116/habbo-js` (builds 128, 135 and
136 keep them all); the ids in brackets are build 116's own header ids, to find the class in its registry.

### Emerald marketplace (NFT)

- Selling an `nft_` item (`MarketplaceModel.unk_f4fb4d`, window `make_nft_marketplace_offer`,
  outgoing `UnknownClass_c29012` 1193, answer `_71e570` 361), buying by product code
  (`UnknownClass_3034bc` 1993, answer `_759b39` 2534 with `SUCCESS` / `NOT_ENOUGH_EMERALDS`),
  emerald item stats (`UnknownClass_fff556` 1339, answer `_e994a6` 431), the emerald balance
  (2138), the emerald texts in the details pane, confirmation and own offers, and icons and names
  by the offer's furni kind.
- Unreachable while the configuration tail leaves emerald selling off and no server sends type 5;
  the parsers already read type 5 and the tail. Habbo's alone: Turbo has no NFT offers.

### Account connections

- Controller: `_unmatched/UnknownClass_04e09b.js` (providers Google and Facebook).
- Outgoing: the list request, with no values (2587), and the unlink (`UnknownClass_9d0fe0`,
  `byte provider, string identifier`; 1857). The build's names call the list request
  `GetAchievementsComposer`: it has the same empty body as build 110's achievements request, and
  the name matcher gave it that name. The achievements window sends the other empty composer,
  `UnknownClass_b50289` (3090), where build 110 sent `GetAchievementsComposer`, so the
  achievements request is unchanged and has nothing to port.
- Incoming: the list (`UnknownMessageEvent_5f63a3`, a list of `byte provider, string identifier,
  string email`; 490), and the unlink's status (2823, named `SeasonalCalendarDailyOfferMessageEvent_2`
  by the same matcher): success, safety locked, or the last sign-in method.
- Layout: `habbo-toolbar-com/me_menu_account_connections`. A hotel that is not Habbo has nothing to
  list here unless it signs players in with Google or Facebook; Turbo does not.

### Small or unplaced

- Third-party licences (`topics_flow_help`'s link, `third_party_licenses`): a page has its own
  licences, so this may never apply; the link is drawn and does nothing.
