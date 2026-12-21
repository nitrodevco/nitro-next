# Following client build 145

This doc covers what Habbo's JavaScript client build 145 (`145_classic-js-2b526329cb8c`, exported
2026-12-18) changes over build 140, and where the port stands with it. These are unchanged: the
protocol (`FLASH34`), the launcher's host API (`hostApiVersion` 1), the features its hello names and
the message registry's set of events and composers. Only the header ids are renumbered, as in every
build. Build 145 is kept at `scripts/prev-145`, with build 140 at `scripts/prev-140` to diff against
(see [Habbo reference code](development.md#habbo-reference-code)); `scripts/habbo-js` is now build
147, which keeps the class names below ([client build 147](client-build-147.md)). Builds 142 to 144
came between 140 and 145 and have no export here. What build 140 changed is in
[client build 140](client-build-140.md).

The build is small. A new-feature notification can offer a product to claim, and `:screenshot`
takes options. The rest is fixes: typing, the chat style menu, `:roomid` and entering the same room
again.

## The templates images.nitrodev.co serves

Build 145's bundles are byte for byte build 140's, so the build 140 templates served since
2026-12-17 need nothing new. See
[client build 128](client-build-128.md#the-templates-imagesnitrodevco-serves) for how to read a
bundle's release.

## Followed

Class names are build 145's under `scripts/prev-145/habbo-js`, which keeps every build 140 name the
[client build 140](client-build-140.md) doc uses. Unnamed classes are written by the six characters
their name ends in.

### Claiming a product

- **The notification** (`NewFeatureNotification`). One whose
  `notifications.new_feature.internal_link.<key>` is `claim_product/open/<id>` is a claim. It stays
  hidden until `HasClaimedProductResponseMessage` answers for that id. Already claimed, it goes
  away. Not claimed, it joins the toolbar, and it opens at once when
  `notifications.new_feature.auto_open_condition.<key>` is `not_claimed:<id>`. A claim with an
  expiry goes away when the expiry passes, not only when it has passed at login.
- **Opening it** asks first: a confirmation with `claim_product.<id>.title` and `.desc`, its OK
  button reading `special_items.claim`. OK sends `ClaimProductMessageComposer`. A
  `ClaimProductResultMessage` for the id takes the notification away unless its result is 4. Without
  the three texts, opening it does nothing.
- **The illustration** (`ConfirmDialog.unk_2bd26f`): `claim_product.<id>.image`, if set, is a picture
  left of the text. It is scaled down to at most 96 pixels wide and 72 high, or less when the text
  and the buttons leave less room. The dialog widens by its width and 12 pixels, then centres again.
- Port: `newFeatureNotificationCommands`, `NewFeatureNotificationSlice`, `NewFeatureNotificationView`;
  the picture is the `illustration` of `showConfirm`, drawn by `SystemDialogsView`.

### Screenshots

- **`:ss`** is now `:screenshot` (`ChatInputWidgetHandler`). Words after the command choose what the
  picture shows:

| Word | Effect |
|---|---|
| `bg`, `background` | The room's background colour behind it instead of transparency |
| `view` | What the view shows, at its zoom, instead of the whole room at full size |
| `me` | Only the user's own avatar |
| `avatars` | Only the avatars |
| `noavatars` | Everything but the avatars |
| `nome` | Everything but the user's own avatar |
| `noshadows` | No avatar shadows |
| `crop` | Cut to what is drawn, the background colour added after |

- **What is always left out** (`RoomEngine.objectInitialized`, the canvas's `takeScreenShot`): the
  tile highlighter, the selection arrow, the chooser's highlight and typing bubbles. An avatar is
  drawn without the glow of being selected or the tint of a wired variable holder.
  `AvatarVisualization` gains getters for the shadow, the typing bubble and the plain image. A left
  out avatar or furni keeps its place, so the picture is the size it would be with it.
- **The file** is named after the room, trimmed, or `Habbo` without one, then the date and time to
  the millisecond: `Room 2026-12-18 14-05-09.042.png`. Build 140's month was one short.
- Port: `roomChatCommands` and `roomDebugCommands` (`readRoomScreenshotOptions`,
  `createRoomScreenshot`), the canvas's `takeScreenShot`, and `AvatarVisualization`'s `shadowSprite`,
  `typingBubbleSprite` and `avatarLookFilters`.

### Typing

- Text that starts with `:` is a command, not chat, so it stops the typing status, also when the chat
  bar is filled from elsewhere (`RoomChatInputView`). The timer that clears the status remembers
  whether a start was sent, so a stop follows only a start.
- Port: `RoomChatInputView`.

### Smaller changes

- **The chat style menu** (`ChatStyleGridView`) widens when the font size title would come within 8
  pixels of the size list, and centres the grid again. Port: `ChatStyleSelectorView`.
- **`:roomid`** does nothing for the room the user is in. Port: `roomChatCommands`.
- **Entering the room the user is in** (`RoomMessageHandler`): when the room engine already holds the
  room, `RoomReadyMessage` builds it again. `RoomSession.reset` now always forgets the own user's
  index and the room's users, not only for another room. Port: `registerRoomDirectoryHandlers`
  disposes and creates the room, keeping the session's state except the own user's index.
- **Avatars** (`AvatarVisualization`) update when the object they use changes, when a typing bubble
  is added rather than every frame it shows, and when the number bubble goes.

## Where the port differs

- **A confirmation with a picture** opens once the picture has loaded, or failed to, at its final
  size. Flash's opens at once and widens when the picture comes, as the port centres a window only
  before it is first shown.
- **A claim sent** counts as on its way until its result comes. Flash's takes whether `send`
  managed to send it.
- **A screenshot's avatars** lose the selection glow and the variable holder tint by taking those
  filters off their sprites, as the port draws them as filters; Flash swaps in a plain image.
  Lights are drawn with their brightness as alpha by a shader of the port's own, after Flash's.
  The stage quality Flash lowers for the draw has no counterpart.
- **The screenshot is downloaded** by the browser, so there is no second try named `Habbo` when
  saving fails. The own avatar is found by the user's id, as the room's index can be missing.
- **Entering the same room again** keeps the room session's state, but the store's other room
  slices, the chat among them, start empty, where Flash's room desktop keeps its widgets.

## Not followed

- **The camera's darkness on the GPU** (`6a3629`, the filter `d1d310`): build 140 drew it on the CPU
  everywhere, build 145 with a shader when the renderer is not Canvas 2D. The port's darkness is
  already a Pixi filter (`RoomDarknessFilter`).
- **`Graphics` colours** round an alpha below 0.000001 to 0. That is the JavaScript port's Canvas 2D
  drawing, which the port does not have.
- **The rest is the build's own housekeeping**: inlined helpers in `HabboCommunicationManager` and
  `RSAKey`, the trax sequencer's worklet minified again, error strings in `MessageClassManager`.

## Checked live

On the development hotel with Turbo, 2026-12-18:

- **Claiming**: with an id Turbo does not know, so it granted nothing. The question and its answer,
  the notification joining the toolbar, the confirmation with pictures of three shapes, the claim,
  the result taking the notification down, and cancelling.
- **Screenshots**: every option, the sizes they give, the hover highlight and the chooser's tint left
  out, and the canvas as it was afterwards.
- **Typing**: a start, then a cancel as soon as the text became a command.
- **`:roomid`** for the room the user is in sends nothing.
- **Entering the same room again**: the room built anew, the own user's index forgotten and found
  again, the ownership kept and the users back.
- **The chat style menu** with a title long enough to widen it.

Not seen live: a product already claimed, a claim's expiry passing, a typing bubble or a light in a
screenshot, a flipped room, and the menu in a language whose title is that long.
