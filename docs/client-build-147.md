# Following client build 147

This doc covers what Habbo's JavaScript client build 147 (`147_classic-js-0922c19fdb53`, exported
2026-12-21) changes over build 145, and where the port stands with it. These are unchanged: the
protocol (`FLASH34`), the launcher's host API (`hostApiVersion` 1), the features its hello names and
the message registry's set of events and composers. Only the header ids are renumbered, as in every
build. Build 147 is the export under `scripts/habbo-js`, with build 145 at `scripts/prev-145` to diff
against (see [Habbo reference code](development.md#habbo-reference-code)). No build 146 is exported
here. What build 145 changed is in [client build 145](client-build-145.md).

The build is small. A user can turn off the warning shown before a room's own windows, and
screenshots show the room as its dimmer colours it. The rest is fixes: a pet's menu waits for wired
as a user's does, and window positions are whole pixels.

## The templates images.nitrodev.co serves

Three bundles change, and images.nitrodev.co served build 147's on 2026-12-21:

- `habbo-toolbar-com`: `me_menu_other_settings` gains the row `ignore_wired_ui_warning`, a checkbox
  and its label, 23 pixels under the row before it. The rows after it move down and the list grows
  from 209 to 232 pixels.
- `habbo-user-defined-room-events-com`: `wired_ui_safety_warning` gains a hidden `cancel` button,
  350 by 28, captioned `${wired.ui.safety.ignore.cancel}`.
- `habbo-localization-com`: the texts `memenu.settings.other.ignore.wired.ui.warning` and
  `wired.ui.safety.ignore.title`, `.message`, `.note`, `.confirm`, `.countdown` and `.cancel`. The
  hotel's texts already carry them, worded a little differently.

See [client build 128](client-build-128.md#the-templates-imagesnitrodevco-serves) for how to read a
bundle's release.

## Followed

Class names are build 147's under `scripts/habbo-js`, which keeps every build 145 name the
[client build 145](client-build-145.md) doc uses. Unnamed classes are written by the six characters
their name ends in.

### Skipping the warning before a room's windows

- **The setting** (`OtherSettingsView`): the me menu's other settings show the new row when
  `wired.ui.safety.ignore.enabled` is true or unset and the room events component is there. Ticking
  the box does not tick it: it asks first. Unticking it clears the setting at once.
- **The question** (`HabboUserDefinedRoomEvents.unk_56de98`, `de264e` in its new mode): the safety
  warning's window with the `wired.ui.safety.ignore` texts, and the template's `cancel` button shown
  6 pixels under the confirm button, the window grown to 12 pixels under it. Confirm counts down as
  the warning's does, with its own text, then sets the setting and ticks the box. Cancel closes the
  question and changes nothing. The question goes with the settings view.
- **The setting is UI flag 4** (`SessionDataManager.setWiredUIWarningIgnored`, `be7e29.unk_285695`),
  beside the friend bar's 1 and the room tools' 2. It is sent with the other flags in
  `SetUIFlagsComposer` when it changes, and comes back in `AccountPreferencesMessage` at login. With
  it set, no room shows the warning (`875458.unk_363503`).
- **Leaving a room with the warning up** (`875458.clear`) holds it back for 60 seconds, in any room
  entered meanwhile.
- Port: `UiFlagEnum.WiredUiWarningIgnored`, `setWiredUiWarningIgnored`, `showWiredUiSafetyWarning`,
  `wiredUiSafetySnooze` (taken by the wired store's `resetRoom`), `WiredUiSafetyWarningView`'s
  `ignore` mode and `ToolbarOtherSettingsView`. Turbo stores the flags as the client sends them, so
  it needed nothing.

### Screenshots

- **The dimmer** (`RoomDesktop.roomOverlayColor`): the static `RoomEngine.takeScreenShot`
  multiplies the picture by the colour the room view is coloured with, channel by channel and
  rounded, its alpha kept. A dimmer that keeps the furniture lights colours the sprites themselves,
  so the overlay is white then and changes nothing.
- **The ground** with `bg` (`RoomDesktop.roomBackgroundFill`) is the background toner's colour as
  the room shows it: multiplied by such a dimmer's colour, as its sprites are.
- **Cropping** moves from `RoomEngine` into the canvas's `takeScreenShot`, which takes `crop` as a
  fourth argument. The sprites are drawn on a transparent fill, the picture is cut to what is drawn
  and laid over the ground. When the ground is opaque and a drawn sprite has a blend mode other than
  normal, the cut is drawn again over the ground (`obf_G2K22`), so the blend falls on the ground as
  it does without `crop`. Build 145 laid the cut over the ground after, where an added sprite had
  blended with transparency.
- Port: `GetRoomOverlayColor`, `GetRoomBackgroundFill`, `readRoomScreenshotOptions` and
  `createRoomScreenshot`, and the canvas's `takeScreenShot`.

### Smaller changes

- **A pet's menu** (`AvatarInfoWidget.updatePetView`) waits for a wired that holds the menus of
  clicked users, as a user's does. The port's `RoomObjectMenuWidget` held every unit's menu already.
- **Window positions** (`WindowController`) are whole pixels. The AS3's are `int`, as are the port's
  (`LayoutWindow.setX` and `setY`).

## Where the port differs

- **The question's countdown**, like the room warning's, starts when the window is made, which the
  first time is before the wired templates have loaded.
- **A blend over the ground** is drawn by clearing to the ground's colour rather than by putting a
  filled rectangle behind the scene. Both give the same pixels.

## Not followed

- **The build's own housekeeping**: `RSAKey` inlined further, error strings in `MessageClassManager`
  and the hello's version string.

## Checked live

On the development hotel with Turbo, 2026-12-21:

- **The setting**: the row, the question with its countdown, confirm and cancel, the flags sent (7
  and back to 3), no warning entering a room with it set, the warning back with it cleared, and the
  setting kept over a new login.
- **The 60 seconds**: leaving a room with its warning up, no warning entering again within them, and
  the warning back after.
- **Screenshots** in a room with added and copied sprites: `crop` with and without `bg`, over black
  and over a toner, against the uncropped picture; a dimmer, and a dimmer that keeps the lights.

Not seen live: a pet's menu held by wired, `view` with `crop`, and the setting turned off by
`wired.ui.safety.ignore.enabled`.
