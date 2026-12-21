# Following client build 136

This doc covers what Habbo's JavaScript client build 136 (`136_classic-js-07d0e5169173`, exported
2026-12-10) changes over build 135, and where the port stands with it. These are unchanged: the
protocol (`FLASH34`), the hello's feature list (only its version string is new), the wire format,
the launcher's host API (`hostApiVersion` 1) and the message registry's set of events and composers.
Only the header ids are renumbered, as in every build. Build 136 is kept at `scripts/prev-136`,
with build 135 at `scripts/prev-135` to diff against (see
[Habbo reference code](development.md#habbo-reference-code)); `scripts/habbo-js` is now build 147,
which keeps the class names below except where [client build 137](client-build-137.md) and
[client build 140](client-build-140.md) say
otherwise. What build 135 changed over build 128
is in [client build 135](client-build-135.md).

The build's one feature affects languages. A hotel language that `:lang` activates now names furni
in that language. It also names some texts in it: posters, the inventory's room layout papers and
sort options, and the room tools' zoom readout. Catalogue, inventory and wired item searches match
both the furni's language name and its original name, and they match Turkish names in Turkish case.
The rest is small fixes. Most of the rest of the build is the JavaScript port's own housekeeping.

## The templates images.nitrodev.co serves

Build 136's templates (`136_classic-js-07d0e5169173`) went up on 2026-12-10 at 17:58 GMT, replacing
build 133's (`133_classic-js-952ce67aa31a`). See
[client build 128](client-build-128.md#the-templates-imagesnitrodevco-serves) for how to read a
bundle's release. Build 136 changes these bundled layouts and assets:

- `habbo-new-navigator/navigator_frame_2`: `doormode_icon` is 16 high at y 95 (was 14 at 96).
- `habbo-window-manager-com`: a new `newnavigator_doormode_friends_small` icon.
- `habbo-navigator-com`: `grs_guest_room_details_long` gains a `doormode_friends` row, with a new
  `doormode_friends` icon. This is the old navigator's room popup.
- `habbo-room-ui-com/pet_commands`: `status_skill_value_text` moves up to y 0.

## Followed

Class names are build 136's under `scripts/prev-136/habbo-js`.

### A hotel language's texts and furni names

- **Loading a language** (`CoreLocalizationManager.loadLocalizationFromURL2`):
  - A definition's `/gamedata/hashes` is asked for as `/gamedata/hashes2` first. The URL as given is
    asked for only when that fails.
  - When `:lang` is used again, the earlier request's files are not read.
  - The definition becomes the active one only once its texts have loaded.
- **Reading the active language** (`getRawValue`): reads the active definition's own texts, or the
  shown texts while no definition is active. `unk_003f47` reads the texts the client booted with.
  - The port keeps both in the system store (`languageTexts`, `bootLocalizations`), and views read
    them through `useRawTranslation`.
  - Its `textInLanguage(key)` is build 136's `getRawValue(key, unk_003f47(key))`: the language's
    text, else the boot's.
- **Loading the furni names** (`SessionDataManager.unk_39afaf`, `unk_dc644d`, `unk_08e88f`;
  `LANGUAGE_CHANGED`):
  - When a definition's hashes name a different furnidata hash from the loaded file's,
    `<furnidata url>/<hash>` is read for its names only (`_unmatched/aOr`, which reads JSON with
    `Mbt` and XML with `Wbt`). Names are keyed by class name. A name is kept when it is not empty
    once trimmed and differs from the class name, and a file with no names is refused.
  - The last three files are cached. A newer language aborts a pending read, and a failed read
    leaves no names.
  - The same hash makes every name the loaded furnidata's, in the language.
  - Port: `furnitureDataCommands.refreshLanguageFurnitureNames` and `utils/furnitureNames`.
- **Applying the names** (`FurnitureData_2`):
  - A name is laid over its furnidata entry. Build 136 adds `_product` (the language name),
    `localizedName2` (the original name) and `obf_ai2` (the name's language) to the entry.
  - The `roomItem.name.<id>` and `wallItem.name.<id>` texts follow the new names, and
    `SESSION_DATA_FURNITURE_NAMES_CHANGED` goes out. When the texts change and the names do not,
    `SESSION_DATA_POSTER_LOCALIZATIONS_LOADED` goes out instead.
  - Port: the system store's `setFurnitureNames`, and `IFurnitureData`'s `translatedName`,
    `originalName` and `nameLanguage`. Views that read the store follow both events.
- **Turkish case** (`StringUtil._searchEntries`): a search lower-cases text in Turkish case for a
  Turkish name and in the plain case otherwise. Port: `searchLowerCase`.

Where the names and texts are read:

- **Catalogue search** (`HabboCatalog.ensureSearchEntries`, `matchesSearchEntry`):
  - A furni's terms are its name, its original name when that differs, and its product's name.
  - A Turkish name is matched by a Turkish-case needle only.
  - When the names change, a search page on show is searched again at once and keeps its selected
    offer (`showSearchResults(offers, true)`).
  - The search's text lasts while the catalogue is hidden, as Flash hides the window and does not
    take it down. A search page made with names that changed meanwhile is searched again as the
    catalogue shows (`CatalogWindowState.ensureSearchEntries`); otherwise the results stay as they
    were.
  - Port: `useCatalogSearch`, with the catalogue store's `searchText` and `searchedFurniture`.
- **Product view** (`Offer.localizationName`, `FurnitureOffer.localizationName`;
  `ProductViewCatalogWidget._headerPreset2`):
  - The language name comes first for a furni offer and for a single-product offer.
  - `FurnitureOffer.localizationId` gives a wall item `wallItem.name.<id>`.
  - The Builders Club addon and loyalty widgets' `item_header` (`BuilderAddonsCatalogWidget`,
    `BuilderLoyaltyCatalogWidget`) is the offer's name in the same way.
  - Port: `getOfferTranslatedName` and `processFurnitureAsOffer`, used by the product and song disk
    views, `CatalogBuilderAddonsWidgetView` and `CatalogBuilderLoyaltyWidgetView`.
- **Inventory** (`GroupItem`, `FurniGridView.passFilter`, `FurniView`):
  - Wallpaper, floor and landscape are named by `inventory.furni.item.<wallpaper|floor|landscape>`'s
    `.name` and `.desc`, in the language. The AS3 already named them by these texts; the port named
    them by their furni data until now.
  - Posters are named by `poster_<id>_name` in the language.
  - The filter matches a name in its language's case and also matches the original name.
  - The sort options read `inventory.sort.<id>` in the language.
  - Port: `useInventoryFurniPage` and `InventoryFurniFilterSlice`.
- **Wired item type selection** (`ItemTypeSelectionPreset`, `ItemTypeTableObject.matchesSubstring`):
  - The search matches the original name, with Turkish case as above.
  - The search is split at each space (`_searchTerms`), and a furni shows when its name, original
    name or code contains every word. The AS3 tests the whole text for each word; the port follows
    build 136.
  - A poster's name comes from the language, else the boot texts, else its key.
  - Port: `WiredItemTypeSelection`.
- **Infostand** (`InfoStandWidgetHandler`, `InfoStandFurniView`):
  - A furni's name is `${roomItem.name.<id>}`, so it follows the names. The port's
    `useRoomFurnitureData` reads the furnidata from the store, so it follows them too.
  - A poster's name is read in the language, and read again when the language changes. Port:
    `useRoomFurnitureData`.
- **Room tools** (`RoomToolsToolbarCtrl.unk_822a61`): `zoom_text` is `room.zoom.text` only while the
  active language has that text, and the bare zoom level otherwise. Port: `RoomToolsView`.
- **Wired header** (`UserDefinedRoomEventsCtrl._headerPreset2`): the name updates when the names
  change. `WiredSetupView` already reads the name from the store.

### Smaller fixes

- **The effect box** (`FurnitureContextMenuWidgetHandler.onEffectBoxOpenDialogRequested`) opens only
  for its owner.
  - `RoomDesktop.isOwnerOfFurniture` gives no ownership to a user id that is not above 0. This change
    covers every caller of the port's `isFurnitureOwnedBy`.
- **The bot badge details** (`InfoStandBotView.showBadgeInfo`) are filled now, like the user's:
  - The name and description are shown, and the description is hidden when empty.
  - The window is `details_list.y + details_list.height + 6` high.
  - Before this, both bot texts stayed empty. Port: `InfostandBotView` draws `BadgeDetailsPopup`.
- **Builders Club furni count** (`HabboCatalog.toggleCatalog`'s new `"manual"` argument):
  - `BuildersClubQueryFurniCount` goes out when a manual toggle opens the Builders Club catalogue,
    once the catalogue has initialized.
  - It does not go out when the catalogue reopens after a placement (`"placement"`), or when a
    toggle hides it. Build 135 sent it on every toggle.
  - Port: `CatalogBuildersClubComponent`, with the window's `reopenedByPlacement`.
- **The paid name change preview** (`_unmatched/UnknownClass_4a83c7`, `RoomUI.unk_80cb9a`,
  `HabboFreeFlowChat.unk_80cb9a`):
  - Outside a room, the chat bubble shows with the user's own figure, as a forced figure.
  - A forced figure's preview bubble takes that figure's colour (`ChatBubbleFactory.getNewChatBubble`).
    Any other forced bubble has no colour, and its colour layer is black. Port:
    `useChatBubbleVisual`'s `preview`, passed by the paid name change and the port's own preview
    tools.
  - The port's chat history keeps each line's speaker as a forced figure, since the history outlives
    the room's user list. It marks such a line (`keptSpeaker`), so the line keeps its speaker's
    colour as Flash's history does.
  - A spectator still gets `name_balloon`.
- **The pets inventory preview** (`PetsView.updatePreview`):
  - `preview_text` stands 2 above `preview_image`, at y 32 at most and never above the grid.
  - The picture is as high as itself, up to 152.
  - `preview_description` follows the picture, and ends at least 1 above `preview_info`.
  - The picture is copied as it is, centred. Build 135 scaled a larger picture down.
- **The new navigator's door icon** (`RoomEntryUtils.getDoorModeIconAsset`): door mode 7, friends
  only, shows `newnavigator_doormode_friends_small`.
- **A song disk's name** (`GroupItem` keeps the song's name for `TRAX_SONG`;
  `TradingView.getTraxSongFurniName`):
  - In the inventory a song disk is named by its song and described by the song's creator. Both
    are empty until the song's info comes, and the inventory asks for a song the session does not
    know (`requestSongInfoWithoutSamples`).
  - The trade window's popup reads `songdisc.info` with the song's name and creator. Hovering a
    disk asks for an unknown song, and the furni's name shows until it comes. An ecotron box's
    popup adds its creation date, which the furni list never sends, so every box shows the same one.
  - The songs are the session's (`soundStore.songInfoById`), shared with the infostand and the
    catalogue's song disk view. Port: `useInventoryFurniPage`, `InventoryTradingView`, `SoundStore`.
- **The furniture label's scrollbar** (`_unmatched/UnknownClass_1cdb2b`): it shows when the text has
  more lines than the input shows (`maxScrollV > 1`). Build 135 compared the text's height with the
  input's maximum.
  - The input is sized to its text as before (`updateInputSize`): as wide as the text on one line,
    between the layout's `width_min` and `width_max`, wrapping once the line is wider; as tall as
    the text, between `height_min` and `height_max`.
  - The port did not size the input until now. Port: `FurnitureLabelView`, wrapping through a
    template input's `wordWrap` binding.

## Already in the port

- **Pet skill bars as whole percentages** (`PetCommandTool`, `* 100 | 0`): `PetTrainingView`
  truncates the skill value.
- **A plane material's tile offset** (`PlaneMaterialCell`): one `tilePosition` for any offset.
  `PlaneMaterialCell` in nitro-renderer tiles the same way.
- **The landing view avatar's figure** (`AvatarImageWidget_2` hears the figure update, the user
  change and the avatar editor): the hotel view reads the own figure from the user store.
- **The seasonal currency indicator's click** (`CurrencyIndicatorBase`, bound so `this` holds).

## Not followed

- **An animation frame's `<direction offset>`** (`runtime/fn_93d1a0`, writing avatar animation
  XML): the AS3's `parseFrames` ignores it.
- **The old navigator's friends-only door mode** (`RoomPopupCtrl`, `grs_guest_room_details_long`):
  the old navigator is not ported (see [feature gaps](feature-gaps.md#not-gaps)).
- **Resending "window blurred" after reconnect** (`SessionDataManager.unk_0a8bec`): the window
  blurred and focused composers (12 and 1197 in this build) are sent again after a reconnect's
  `HANDSHAKED` while the window is still blurred. These composers are the JavaScript client's own
  and are not in the AS3. The port sends neither: Turbo's revision has no header ids for them.
- **JavaScript housekeeping that a page does not see:**
  - listeners bound once and removed on dispose (`HabboTracking`, `HabboFriendList`,
    `HabboGroupsManager`, `HabboHelp`, `GroupForumController`, `SeasonalCurrencyIndicator`)
  - `TableView.updateObject` and `RoomSessionManager.roomViewerMode` as a getter
  - `TextField` scroll clamping and `GraphicContext.containsPoint`
  - the fetch abort signal, and `MessageClassManager`'s and `RSAKey`'s renamed internals
