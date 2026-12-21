# Following client build 140

This doc covers what Habbo's JavaScript client build 140 (`140_classic-js-017c98ab5911`, exported
2026-12-17) changes over build 137, and where the port stands with it. These are unchanged: the
protocol (`FLASH34`), the launcher's host API (`hostApiVersion` 1) and the features its hello names.
Build 140 is kept at `scripts/prev-140`, with build 137 at `scripts/prev-137` to diff against (see
[Habbo reference code](development.md#habbo-reference-code)); `scripts/habbo-js` is now build 147,
which keeps the class names below ([client build 145](client-build-145.md), [client build 147](client-build-147.md)). What build 137 changed
is in [client build 137](client-build-137.md).

Two systems are new. Groups get an overview window and invitations. Wired gets 33 box codes, and with
them windows it opens for a user, options in context menus, a camera it controls and sounds it plays.
The message registry gains 15 events and 16 composers.

## The packets

- **Ids.** Build 140's own ids are renumbered, as in every build, and a Flash revision has none for
  these packets. The port and Turbo give them 7760 to 7786 from the shared block
  ([packets](packets.md)), the same on both sides.
- **Changed layouts are tails.** With no new feature in the hello, every longer layout is read by the
  bytes left, so either side works with the other's older layout:

| Packet | Added |
|---|---|
| `AccountPreferencesMessage` | The keyboard layout and the wired volume. Without them: 0, and the volume stays the client's own. |
| `SetSoundSettingsComposer` | The wired volume, when the client has one |
| `ConfigurationItemStatesMessage` | A boolean the build reads and ignores, then whether taking photos is off |
| `ChatMessage`, `ShoutMessage`, `WhisperMessage` | The speech visibility colour after the location. With it, a location of (-1, -1) means none. |
| `WiredEnvironmentMessage` | The window inputs some trigger in the room waits for, and whether to show the safety reminder |
| `WiredClickUserResponseMessage` | The options of the user's menu |
| `MemberDataParser` | Member type 5, invited, ends with the invitation's id |

- **The room's own group.** The integer at the end of a user in `UsersMessage`, and the one after the
  status in `UserUpdateMessage`, were on the wire and ignored. They are the user's standing in the
  group of the room: 0 none, 1 owner, 2 admin, 3 member.
- **`WiredContext`** gains sections 9 to 13 ([wired](wired.md#what-the-server-tells-the-editor)).

## The templates images.nitrodev.co serves

Build 140's, since 2026-12-17. See
[client build 128](client-build-128.md#the-templates-imagesnitrodevco-serves) for how to read a
bundle's release. New layouts:

- `habbo-groups-com`: `groups_overview`, `group_invitation`, `group_invitation_settings` and
  `group_invite_friends`; `group`, `group_info_window` and `guild_members_window` changed.
- `habbo-user-defined-room-events-com`: `wired_ui_dialog`, `wired_ui_keyboard`, `wired_ui_cutscene`
  and `wired_ui_safety_warning`.
- `habbo-room-ui-com`: `cinematic_camera`, `cinematic_speech` and `wired_context_menu`.
- `habbo-window-manager-com`: the skins and images these use. The Discord images are gone.

The hotel's texts are build 140's except two, for which the port's fallbacks show:
`camera.alert.disabled_in_room` and `wiredfurni.params.give_effect.id`.

## Followed

Class names are build 140's under `scripts/prev-140/habbo-js`, and builds 145 and 147 keep them; most are
unnamed there, and are written here by the six characters their name ends in.

### Groups

- **The groups window** (`d092c5`, its pages `b27045`, window `e0e4f6`, list `ec67df`, rows
  `b274dd`): all, owned, administered, invitations, popular and new groups, with a search. The me
  menu's groups entry opens it and shows how many invitations wait; so do the links `groups/open`
  and `groups/invites`.
- **Invitations**: a popup for one that arrives (`aa2927`, queued by `7da754`), accepting, rejecting
  one or all, and who may send them (`c3b632`).
- **Inviting**: friends, from the group's window (`cc4d70`, rows `9856db`), and a user in the room to
  the room's own group, from their menu (`AvatarMenuView`).
- **The group's window** has a new look (`DetailsWindowCtrl`, `20397b`). The members window lists
  the invited and can cancel an invitation.
- Port: `views/groups`, `commands/groups`, `GroupsOverviewSlice`.

### Windows wired opens for a user

- A furni holds a notification, a warning, a confirmation, a keyboard or a cutscene's choices
  (`ece851`, the controller is `875458`). Every press goes to the server. The client waits for the
  answer only when a trigger in the room listens for that input; the rest, and every key of a
  keyboard, it answers itself.
- **The keyboard** (`3ae1e1`, keys `133dd9`, layouts `7b52f2` and `4371cd`) takes the user's own keys
  while no text field has them. The other settings have the keyboard's layout: QWERTY, AZERTY or
  QWERTZ.
- **A cutscene's choices** (`3f4bcb`, `bf5e59`, `220b04`) stand at the bottom of the screen, in pages
  when they do not fit.
- **The safety reminder** (`de264e`) comes before the first such window of a session.
- **The editor** (`ae4f22`, with `0e8440`, `cb5f01` and `9c947b`) opens from the furni.
- Port: `views/wired-ui`, `wired/ui`, `WiredUiSlice`.

### Options in context menus

- The add-on 2004 gives a user's or a furni's menu options of its own (`706519`, `0efbc4`,
  `ef509d`, `e81833`). A user's menu waits for the server's answer and can go back to the normal one.
- Port: `RoomObjectMenuWired` and `RoomObjectMenuWidget`.

### The camera

- Wired takes control of the user's camera (`0e5e59`, operations `e7d8b8`): it moves, follows,
  zooms and shakes, shows effects (`971896`), darkens all but a place (`d54ca2`), and lets furni,
  bots, pets and users speak in a box at the bottom (`bb7890`, `b4aa8d`). Bars and an indicator
  frame the room (`6a3629`).
- While it has control, the chat, the room's tools, the purse, walking, zooming and clicking give way
  unless the box allows them. A skip button gives control back.
- Port: `src/cinematic`, `views/room-widgets/cinematic`, `RoomCinematicSlice`, and the room engine's
  `CINEMATIC_CAMERA_CONTROL` event.

### Wired boxes

| Box | Codes | Classes |
|---|---|---|
| Invite to and remove from a group | actions 65, 66 | `614c90` |
| Show and hide a window | actions 67, 68 | `de9cfa`, `cd59a2` |
| Camera: stop, shake, move, follow, zoom, effect, control | actions 70 to 76 | `a131c1`, `303763`, `59ec5c`, `9c7dc3`, `350696`, `3ab8e5`, `9620d3` |
| A pet by its name; users and furni walking to a place | actions 77, 78, 81 | `b4312b`, `f3e025`, `0b1060` |
| Camera: darkness, speech, close the speech | actions 79, 80, 86 | `85751c`, `83f113`, `35e05e` |
| Who sees the triggering speech | action 82 | `46702a` |
| Give an effect by its id, or one of the sandbox's; play a sample | actions 83, 84, 85 | `84d688`, `13d796`, `1da837` |
| A window is open; the camera is controlled; the user wears an effect | conditions 47 to 49, 50 to 52 inverted | `842386`, `9fc254`, `e4c7cb` |
| Joining or leaving a group; a window closed; a window's input; the camera skipped; a menu option chosen | triggers 31 to 35 | `b795cd`, `9a5719`, `c515e4`, `a2j`, `ceb21a` |
| Options in a context menu | add-on 2004 | `4b76bd` |

Trigger 1's place in the list is a new class too (`50a72b`). How the definitions read what these
need is in [wired](wired.md).

### Smaller changes

- **Wired sounds** (`4cc74b`): a sample plays at the wired volume, a new row in the sound settings.
- **Speech only some can see** has a coloured mark on its bubble (`b03ae7`).
- **The whisper setting of wired is gone** from the other settings; its place in
  `WiredSetPreferencesComposer` is always false.
- **The photo camera** closes with an alert where the room turns photos off (`CameraWidgetHandler`).
- **The chooser** highlights what its rows name (`RoomObjectHighLighter`).
- **The wired menu** loses its Discord link.

## Where the port differs

- **Groups**: the four new windows open centred each time. The invite friends list goes back to the
  top only when the page shown changes. `canBeAskedAsFriend` is not cleared after an invitation.
- **Wired windows**: a second answer to one click on a user can still open the menu. A plain bot's
  name waits for the server's answer. A furni menu's answer that comes after another furni was
  selected is kept and not shown.
- **Wired editor**: an invalid number in a collapsed section is dropped. The darkness box's variable
  popups stay open when its shape changes. A missing dropdown value is -1 only for user effects.
- **The camera**:
  - The blur covers the whole picture with Pixi's box blur, and the darkness is a filter with a mask.
    Effects are tinted sprites, the lightning on top.
  - A speaking pet's portrait is its 64 graphic at half size, as there are
    no 32 graphics. A furni's is its icon.
  - Operations for another room are dropped.
  - `setMouseEventsDisabledRect` is not ported; the port's own boxes take the clicks.

## Not followed

- **`SelfDonationTool`'s state picker** (`wired_donation_view`): compiled out of the build. The port
  sends its string empty.
- **The composer `d10d68`**: registered, and nothing sends it.

## Turbo

Turbo answers all of it: its `docs/groups.md` and `docs/wired-build-140.md` say how, and list what
was guessed where neither the client nor its texts say what Habbo's server does. What to know here:

- Groups need the migration `AddGroupInvitations`, which also stores the keyboard layout and the
  wired volume.
- A room's monitor counts four new errors. One is a camera effect for a user whose camera wired does
  not control: Turbo does not send it, as the client would drop it.
- The room refuses walking, clicks and furni use that the camera's box does not allow. The chat bar
  and the zoom are the client's alone.
- The photo flag of `ConfigurationItemStatesMessage` is always false
  ([server gaps](server-gaps.md#known-behaviour-gaps)).

## Checked live

On the development hotel with the server's packets fed to the client, as the hotel's Turbo did not have them
(see [Server gaps](server-gaps.md#checking-a-client-feature-without-the-server)):

- The groups window, invitations and their settings, the members and group windows.
- All five kinds of wired window and the editors, with what they send; both context menus.
- The camera's bars, shapes of darkness, blur and three more effects, speech, skip, and the state
  after leaving the room in the middle.
- Every new box opens. Most were also looked at, in one wired style only.

With Turbo itself, after its windows were corrected against a recording of Habbo (2026-12-17, its
`docs/wired-build-140.md`): the defaults of the six window boxes and of the keyboard, and opening,
pressing, closing, editing and picking up the windows, with the messages in the order Habbo sends
them.

Not seen live: the invite friends window with friends in it, the chooser's highlight, the photo
alert, the new boxes in the other wired styles, the trax pack picker, and resizing the window while
the camera is controlled.
