# Following client build 128

What Habbo's JavaScript client build 128 (`128_classic-js-20a475fd1557`, exported 2026-12-02) changes
over build 116, and where the port stands with it. The protocol (`FLASH34`), the hello's feature
list, the wire format and the launcher's host API (`hostApiVersion` 1) are unchanged. Build 128 is
kept at `scripts/prev-128`, with build 116 at `scripts/prev-116` to diff against (see
[Habbo reference code](development.md#habbo-reference-code)); `scripts/habbo-js` is now build 147,
which keeps the class names below except where [client build 135](client-build-135.md),
[client build 136](client-build-136.md), [client build 137](client-build-137.md) and
[client build 140](client-build-140.md) say otherwise. Where build 116's own port stands, and how
a feature is ported, is in [client build 116](client-build-116.md).

## The templates images.nitrodev.co serves

turbo-admin builds the client's template bundles from a client release, and the client loads them
from `asset.bundles.templates` (`https://images.nitrodev.co/bundled/templates/%libname%.nitro`).
Each library's `templates.json` names its release in `version`: read it in the page with
`GetAssetManager().getBundleFile('<library>', 'templates').version`, or unzip the bundle.

Build 128's templates (`128_classic-js-20a475fd1557`) went up on 2026-12-03 at 04:32 GMT, replacing
build 123's (`123_classic-js-699136247611`, a release between 116 and 128 with no export here).
Cloudflare keeps a bundle for four hours (`Cache-Control: max-age=14400`) and keeps a separate copy
for requests that send an `Origin` header, as the client's do: for up to four hours after a release
goes up, the client can still draw the previous one's templates while `curl` already gets the new
ones. A query string on the url (`?v=128`) reaches the new copy from the page.

Build 123's templates already carried nearly all of build 128's layouts: the simple alert's
scrolling `message_list`, the habbicon price rows, the private marketplace's search, sort and recall
controls, the make offer friend search, the gift card's `close_button`, the restyled room table of
the inventory's `furni_by_room` page and `pet_holiday_confirm`. In the ten libraries the client had
loaded under build 123, build 128 changes only `user_view`, and adds `worn_collectible_cards`,
`icon_ltd` and `common_check_mark_grey`. The served chat style bundle (`habbo-free-flow-chat-com`,
published with build 123's templates) already has build 128's NFT chat style margins, and the
window manager library's theme (`theme-variants.json`) already had build 128's `icon_88`. Every
control these templates add is now bound (below). The `furni_by_room` restyle is the layout's alone:
build 128's code for the page is build 116's, so the page draws it as served.

## Followed

Class names are build 128's under `scripts/habbo-js`. The one new packet took 7745 from the
7700-7799 block the port and Turbo share (see
[client build 116](client-build-116.md#how-a-feature-is-ported)).

| Change | Where |
|---|---|
| The simple alert makes `message_list` as tall as its message while the alert fits the desktop, and again when the desktop resizes (`SimpleAlertDialog.resizeWindow`) | `SimpleAlertView`; nitro-theme's `getSpacing` reads a list's gap back |
| The opened gift card shows `close_button`, and none of the room and inventory buttons, for builders club furni placed nowhere (`placedItemId <= 0` and a `builders_club` or `loyalty_bc` product code) | `FurniturePresentOpenedWidget`, `FurniturePresentOpenedView` |
| Snowflakes' small price icon is style 88 (13x13), the big one still 27 (`createSeasonalCurrencyIconMap`) | `utils/currencyIconStyle.ts` |

### Paid name change, rebuilt

- `_unmatched/UnknownClass_b2d590` replaces build 116's `UnknownClass_865deb`, with three helpers:
  `UnknownClass_d4f944` (the requirements: cooldown, club, funds against the purse's credits and
  the offer's activity points, slots; banned, unavailable, loading), `UnknownClass_4a83c7` (the
  avatar in a room previewer, floor 301, wall 501, landscape 1.2, with the typed name as a chat
  bubble in the user's chat style: `RoomUI` and `HabboFreeFlowChat` gain a bubble drawn outside the
  pool) and `UnknownClass_0b1751` (the reserved names as a list, a release button per row and an
  "n / limit" count, where build 116 had a menu and one button).
- The input starts empty under "Currently <name>"; the name rules are a tip. A name that differs
  from the user's only in case, or is one of their reserved names, counts as available whatever the
  check says. The confirm checks again that the price has not changed. The window also refreshes on
  `UserRightsMessageEvent` and `PurseUpdateEvent`; `CheckUserNameResultMessageEvent` gains code 6,
  "change not allowed". The packets are build 116's.
- The avatar editor's `avatar_name_change` link is never shown: the profile's `change_own_name`
  (now captioned `help.tutorial.button.changename`) is the only way in. `premium.name.change.enabled`
  is no longer read; `register.allowed.characters` is new. About thirty `avatareditor.name.*` keys
  are new, and the window reads `profile.namechange.*`, `profile.requirements.*` and
  `login.create_avatar.choose_name.*` texts.
- Build 128's `RoomUsersHandler` renames the user in the room when `UserObjectEvent` brings a name
  the room data does not have (`updateNameByIndex`).
- Port: `PaidNameChangeView` with `paidNameChangeWindow`, `paidNameChangeRequirementsPanel`,
  `paidNameChangeReservationsList`, `PaidNameChangePreview` (previewer room 1004) and
  `PaidNameChangeRulesTip`; `UserPaidNameChangeSlice`, `paidNameChangeCommands`; `AvatarEditor`
  (the link hidden), `UserProfileView`, `registerRoomUserHandlers`.
- Left out: the tip's pointer stays where its layout puts it (a template binding has no
  `BubbleController.pointerOffset`); the preview's bubble does not take a chat style picked in the
  chat input and not sent yet, which the chat input keeps to itself; and a check or a change is
  taken as sent, where build 128 refuses without a connection.

### Private marketplace: search, sort and recall all

- `_unmatched/UnknownClass_7924a9`: `search_input` (with `search_button`, `clear_search` and Enter)
  matches the name, the description and the other user's name; `price_sort` orders received offers
  by price; `recall_all_button` takes back every open sent offer, locking the buttons until the
  answer or 15 s. Open offers show the time left (`L9e`, at least a minute,
  `catalog.marketplace.offer.time_left`), the status says how many were found, a failed purchase
  shows `catalog.alert.purchaseerror.description`.
- Recall all is a new empty composer, `_unmatched/UnknownRoomAdPurchaseInitiatedComposer_07fca8`
  (2411 in build 128's registry), answered by the cancel result; taking back one offer is still
  `UnknownPurchaseVipMembershipExtensionComposer_1793f2`.
- Port: `CatalogMarketPlacePrivateWidgetView` with `privateMarketplaceRows`,
  `CatalogMarketplaceSlice`, `catalogMarketplaceCommands`, and nitro-packets'
  `RecallAllPrivateMarketplaceOffersComposer` (7745). Turbo: `CancelAllPrivateMarketplaceOffersMessage`
  (7745), answered with `PrivateMarketplaceCancelResultMessageComposer`.

### Make offer: friend search

- `inventory/marketplace/MarketplaceView`: `recipient_search` filters the friends, at most six, an
  exact match first; "Public offer" is listed only while the search is empty, and the offer is
  disabled until something is chosen. Result code 5 shows `shop.marketplace.item.not.tradeable`.
- Port: `InventoryMakeMarketplaceOfferView` with `marketplaceRecipients`,
  `inventoryMarketplaceCommands`. Client only.

### Pets: location filter and holidays

- `inventory/pets/PetsView`: the pets page's new `filter.location` menu (anywhere, in the inventory,
  in a room); retirement is worded as a holiday and confirmed in `pet_holiday_confirm` with
  `notif_image_pet_holiday_100`; the preview panel is laid out from the bottom up and offers no
  buttons for a pet in the current room; a pet's room reads "In room (#id)".
- The pet respect notification's pet data has no room any more (`PetData`'s `includesRoom: false`
  in `PetRespectNotificationParser`).
- Port: `useInventoryPetsPage` with `inventoryPetsFilter`, `InventoryPetHolidayConfirmView` (mounted
  beside the inventory window, see [porting gotchas](porting-gotchas.md#theme)), `InventoryPetsSlice`,
  `inventoryPetsCommands`; nitro-packets' `PetDataParser` (`includesRoom`) and
  `PetRespectNotificationEventMessage`. Turbo writes the notification without the room; the bytes of
  a server that still appends it go unread.

### Worn collectible cards

- `_unmatched/UnknownClass_16f02a` from `InfoStandUserView`: the `nft_trigger` and `ltd_trigger`
  badges (`icon_nft`, `icon_ltd`) open `worn_collectible_cards` left of the infostand, on hover
  (hidden 180 ms after) and pinned by a click, closed by Esc or a click elsewhere. An NFT card is
  `infostand.text.nft_avatar` and its token; an LTD card the furni's name, "serial / size" and icon.
- Port: `InfostandUserView`, `InfostandWornCollectibleCardsView` with
  `useInfostandWornCollectibleCards`, `utils/wornCollectibles.ts`. The data is what the port already
  reads under `avatar_collectibles`.

### Smaller

- **The furni area menu lists avatars, pets and bots** under the cursor too (`UnknownClass_2b0901`,
  `FurniChooserWidget`, `UserChooserWidgetHandler`): a head for a user, a room object image for a
  pet or bot, `infostand.blocked_user` and no icon for a blocked user. A unit's row goes when it
  leaves the room, the menu closes when the room disables the user chooser, and choosing a unit does
  nothing while it is disabled. Port: `FurniAreaMenuView` with `FurniAreaMenuIcons`,
  `RoomChooserSlice`, `roomChooserCommands`, `RoomFurniChooserWidget`.
- **Habbicon prices** are a credits row, shown with credits or without activity points, and an
  activity points row with its own icon, shown with activity points (`*_credits_row`,
  `*_activity_points_row` in `HabbiconPurchaseConfirmationView`, `HabbiconRewardPanelView`,
  `HabbiconPopupController`). A `NotEnoughBalanceMessageEvent` closes a pending confirmation. The
  unseen habbicons are the controller's own - the chat input's count and the picker's marks, cleared
  when the picker closes - and no longer inventory unseen category 8, which build 128's
  `UnseenItemCategoryEnum` drops. Port: `views/habbicons/habbiconPrice.ts` and the hub's views,
  `registerHabbiconHandlers`, `HabbiconControllerSlice`, `RoomChatInputView`, `MessengerView`,
  `HabbiconPickerView`.
  No habbicon on the development hotel has a price: the rows were checked with prices set in the
  page.
- **Links.** A page is opened only for an http or https URL with no user name or password,
  resolved against the page (`_unmatched/_je.js`, `navigateToURL`), and `ExternalInterface` calls
  only an allowlist of page functions instead of evaluating its argument. Port:
  `utils/openWebPage.ts` (`resolveWebPageUrl`) and `utils/callPageFunction.ts` (`PAGE_FUNCTIONS`).
- **Camera render data** (`AvatarVisualization.getSpriteList`): the shadow's z is its depth relative
  to the avatar's, and for an avatar that cannot stand up the effect sprites and the shadow are
  moved up by the effect's own offset. Port: nitro-renderer's `AvatarVisualization`.
- **Avatar effects** can set `frameSource="counter"` on an animation layer to keep the counter's
  frame (`AnimationLayerData`, `AvatarImageCache`); no bundled effect uses it yet. Port:
  `AvatarAnimationLayerData.frameFromCounter`, `AvatarImageCache`.
- **Room previewers** are disposed with their widget (`RoomPreviewerWidget.dispose`), and
  `RoomEngine.disposeRoom` sends no `RoomEngineEvent.DISPOSED` for a previewer room. Port:
  `Room.dispose`, and `useRoomPreviewer`'s `disposesRoom` for the `room_previewer` widgets - the
  avatar editor, the paid name change preview and the collectibles' effect preview. The catalogue's
  and the inventory's previewers keep their rooms, as Flash's do.

## Not followed

- The pre-encryption marker class, the launcher's content security policy and host globals, the
  WebGL context restore counter now kept by the client (`_unmatched/xar.js`: the port has never
  rebuilt textures after a lost context), and the memory fixes across `BitmapData`, the chat
  bubbles, the avatar caches and the sounds: the port's socket is plaintext, the client is a page,
  and its renderer and caches are its own.
- Custom variables of `tile_fxprovider_nfs` editable by its room's owner, its furni owner or a
  controller in Habbo's own test environments (`environment.id` s1, s2, d63, dev, local): Habbo's
  alone.

## Finding a class

The name matcher lost a few classes that changed between the builds. Build 116's
`flash/external/ExternalInterface` is `_unmatched/UnknownClass_7aab59.js` in build 128,
`runtime/navigateToURL` is `_unmatched/navigateToURL.js`, `runtime/XMLFactoryImpl` is
`_unmatched/m_r.js`, and the pre-encryption marker `wireformat/_Ct` is `$2` in `vendor/vendor.js`.
