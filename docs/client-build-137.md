# Following client build 137

This doc covers what Habbo's JavaScript client build 137 (`137_classic-js-bc4f889fbe6f`, exported
2026-12-16) changes over build 136, and where the port stands with it. These are unchanged: the
protocol (`FLASH34`), the launcher's host API (`hostApiVersion` 1) and the message registry's set of
events and composers. Only the header ids are renumbered, as in every build. Build 137 is
kept at `scripts/prev-137`, with build 136 at `scripts/prev-136` to diff against (see
[Habbo reference code](development.md#habbo-reference-code)); `scripts/habbo-js` is now build 147,
which keeps the class names below except where [client build 140](client-build-140.md) says
otherwise. What build 136 changed over build 135
is in [client build 136](client-build-136.md).

The hello names one more feature, `trax_playlist_machine_id`, so one packet changes. The build's
main work is the room's music: a jukebox and the sound machines play beside each other. Text fields
get back the menu Flash Player opened on a right click. The rest is small fixes: the marketplace's
selling, the habbicon reward's price, opened gifts and a few others.

## The templates images.nitrodev.co serves

Build 140's templates, served since 2026-12-17, have both changes below. Build 136's
(`136_classic-js-07d0e5169173`) were up from 2026-12-10 at 17:58 GMT until then. See
[client build 128](client-build-128.md#the-templates-imagesnitrodevco-serves) for how to read a
bundle's release. Build 137 changes two bundled layouts:

- `habbo-catalog-com/habbicon_view`: the reward's two price rows stand side by side in a new
  `reward_buy_prices` box, with the buy button right below, and `reward_buy_container` is 87 high
  (was 107).
- `habbo-room-ui-com/furni_view`: `icon_193`'s image address loses a doubled slash.

The port lays the habbicon reward's price out in one line or in build 136's two rows, whichever the
template has.

## Followed

Class names are build 137's under `scripts/prev-137/habbo-js`.

### The room's music

- **The hello feature `trax_playlist_machine_id`** (`PlayListMessageParser`): a sound machine's list
  of songs ends with the machine's item id.
  - The parser reads it when four bytes are left and gives -1 otherwise. It does not ask whether the
    feature was announced, so neither side breaks on the other's older layout. The port reads it the
    same way.
  - The port announces the feature once the hotel's `client.capabilities` names it
    ([packets](packets.md#layouts-a-client-asks-for)).
- **A jukebox and sound machines side by side** (`HabboMusicController`,
  `SoundMachinePlayListController`, `JukeboxPlayListController`):
  - The controller keeps one playlist for the jukeboxes and one for the sound machines, each with the
    ids of its machines in the room. A playlist goes when the last machine of its kind does. Build
    136 kept one playlist, so the second kind to arrive replaced the first.
  - Of several sound machines, the one switched on last plays. Switching off another one, or taking
    it away, changes nothing.
  - A list naming another machine than the one that plays is ignored. A list naming none (-1) is
    taken.
  - The jukebox stops only a song it started.
  - Port: the same three classes under `nitro-react/src/sound/music`. The room store lists the
    room's machines (`RoomSoundSlice.musicMachines`), and `followMusicMachines` tells the controller
    what changed.
- **Turbo**:
  - A list names its machine for a session with the feature.
  - The request for a list names none, so every machine that plays answers such a session, and one
    answers any other.
  - The jukebox's packets reach a jukebox before a sound machine, whichever was placed first.
  - A sound machine no longer sends the room `NowPlaying`, which a jukebox beside it would play.

### The menu of a text field

- **A right click on a selectable text field** (`TextField`, `MouseEvent_2`) opens an HTML popover at
  the pointer with Cut, Copy, Paste, Delete and Select All, in English whatever the hotel speaks.
  - An item that cannot do anything is greyed out: Cut and Copy without a selection or in a password
    field, Cut, Paste and Delete in a field that cannot be edited, Select All in an empty one.
  - The arrow keys, Home, End, Enter, Space and Escape work in it. It closes when the window or the
    field loses focus.
  - An item runs only while the field still has the text and the selection the menu opened on.
  - On a Mac, a left press with Ctrl held is a right click.
- Port: `TextInput` opens `nitro-theme/src/utils/textContextMenu.ts` on its hidden native input. The
  text goes in through the browser's own editing, so Ctrl+Z takes it back and the field's length
  limit holds.

### Smaller fixes

- **Selling on the marketplace** (`MarketplaceModel`, `MarketplaceView`):
  - Releasing the items also takes down the confirmation and the open window.
  - Starting a sale while one is waiting for its confirmation brings the confirmation to the front.
    There is one confirmation at a time.
  - Confirming does nothing unless a group waits for its price and no items are locked already.
  - Not being able to make offers (codes 2, 3 and 6) releases the items and then alerts. Closing an
    alert releases nothing.
  - Port: `inventoryMarketplaceCommands`, `InventoryMakeMarketplaceOfferView` and
    `InventoryBuyMarketplaceTokensView`.
- **The habbicon reward's price** (`HabbiconRewardPanelView`):
  - The credits and the activity points stand in one line in the middle of `reward_buy_prices`, each
    icon 2 after its amount and the two 6 apart.
  - The amounts start at the layout's font size and take a smaller one while the line is wider than
    the box.
  - Port: `placeHabbiconPriceGroups`, on `LayoutWindow.setFontSize`: a text whose code sets its font
    size once the layout is built (`ITextWindow.fontSize`) is measured and drawn at that size.
- **An opened gift** (`PresentFurniWidget`): the keep, place and put in inventory buttons are hidden
  unless the gift stands in the room or is a floor item, a wall item or a pet. Port:
  `FurniturePresentOpenedWidget`.
- **The mystery trophy** (`FurnitureContextMenuWidgetHandler`) opens for its owner alone. Port:
  `FurnitureMysteryTrophyWidget`.
- **The new user's name field** (`friendbar/onBoardingHc`'s name change dialog): focusing it the first time empties it only
  while it still holds the name it came with. Build 136 emptied what the user had typed. Port:
  `OnboardingNameView`.

## Already in the port

- **The chat's reminder to a new user** is never sent as a message: the port draws it as a
  placeholder, which is not the field's text.
- **The me menu's count** includes unread forums (`ToolbarView`).
- **The API key section** reports no change while it is built.
- **The connection**: the port keeps one socket, ignores the events of a socket it replaced and
  retries only after a close.
- **An avatar image** keeps its canvas between draws (`AvatarImage` in nitro-renderer).
- **The names in the NFT transfer tab** (`TransferNftsTab`).

## Not followed

- **The marketplace's emerald offers**: Turbo has no NFTs (see [feature gaps](feature-gaps.md)).
- **The old navigator** (`NavigatorData` gives no last message of another kind): it is not ported
  (see [feature gaps](feature-gaps.md#not-gaps)).
- **Ctrl and a left press as a right click on a Mac** anywhere but in a text field.
- **JavaScript housekeeping that a page does not see:**
  - `fillText` without a maximum width: the port draws text through its own Flash text layout
  - the shared scratch `BitmapData`s and `dispatchFrameEvent`
  - `AlertDialog.bringToFront`, which only the marketplace's confirmation uses, and
    `HabboNotifications` disposing its single notification controller
