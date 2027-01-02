# Feature gaps

What the port does not do yet, as of client revision `WIN63-202609091217-117204808` and Habbo's
JavaScript client build 153: whole systems with no window, and gaps inside otherwise ported
features. Use it to pick work, and to tell a missing feature from a bug before debugging something
that was never built.

Checked against the Flash client package by package on 2026-10-25: every text key and layout a
Flash package uses that the port never names was looked at by hand. Checked again on 2026-12-10
against the packet coverage, the client's own notes, the code behind each row and Turbo at
`3d7e16e` (2026-12-10) for what the server answers; the AS3 was not at hand for that pass. The
packet counts, the live hotel's variables and the notes in the code were checked again on
2027-01-01. A gap with no packet, text or layout of its own can still be missing from the list.
Update it when a gap is closed or found.

## How the list is made

Check each source again after a revision bump or a feature port:

- **Packet coverage.** `node tools/packet-coverage.mjs` lists, by feature area, the incoming
  messages nothing in the client listens to and the outgoing composers nothing sends: on
  2027-01-01, 71 of 634 incoming and 88 of 623 outgoing. A packet counts as used when its class
  name appears in the client's source, so a registered listener that does nothing still counts. One
  the manifest names and the port has no class for is not counted at all.
- **The port's own notes.** Views, stores and handlers state what they leave out; search the
  client for `not ported` and `Not ported:`. Those a player can notice and that have no row of
  their own are under [Smaller gaps the code notes](#smaller-gaps-the-code-notes); the rest (a
  tooltip's delay, an event nothing listens to) are only in the code. A note can outlive its gap:
  check the code it names before trusting it (see [Refactoring](refactoring.md#open)).
- **The drift checks.** `handlers.py` in the local drift tool (see
  [Staying in step](staying-in-step.md)) names the Flash class that handles each unsubscribed
  packet, and `known.HANDLERS_UNHANDLED` gives the reason for every packet left unhandled on
  purpose.

Not every unused packet is a gap: see [Not gaps](#not-gaps). What Turbo does not answer yet is in
[Server gaps](server-gaps.md).

## Whole features with no window

Most of these are switched off on the live hotel, as the last column says with the external
variable that does it: porting them changes nothing a live hotel player sees.

| Feature | What is missing | Packet areas | Live hotel |
|---|---|---|---|
| Help, call for help and guides | Guide sessions, chat review, the safety quiz, and the pending calls window (`pending_request`, keep or discard the report already waiting), which only a guide session's report opens (`GuideSessionController.tryOpeningReportWindow`): the report window itself (`TopicsFlowHelpController`) never asks for pending calls, and the old help window that did has no way in. Turbo answers `GetPendingCallsForHelp` already. Ported: reporting a user, a room, an instant message or a photo (`views/help`, `helpCommands`, the navigator's room info bubble), and the sanctions, my reports and name change views. | `Help`, `Callforhelp` | Guides and chat review off (`guides.enabled=false`, `guardians.enabled=false`); the safety quiz belongs to them |
| Talent track and the daily quest | Talent track levels, and the talent track window (`TalentTrackController`, which also sends `GuideAdvertisementRead`) the hotel view's `habbotalentspromo` button asks for (`GetTalentTrack`). Ported: the hotel view's daily quest widget and element; the quest list, details, tracker and completed dialog (`views/quests`); community goals, in the hotel view; the achievement browser, score and standard award packets - see [achievement client](achievements.md). | `Quest`, `Talent` | Off (`talent.track.enabled=false`) |
| Game centre | The SnowWar game itself (it needs the game engine), leaderboards, weekly rewards. Ported: the games window (`views/game-center`, `commands/game-center`) - the toolbar icon, quick play, the instructions, games left, the token buttons (`buySnowWarTokensOffer`) and the lobby up to the game's start, which closes the window. The staff chat command `:csmm` (`GameManager.generateChecksumMismatch`) waits on the game manager. The games window's leaderboard link opens nothing yet: its window (`LeaderboardViewController`) shows with `games.highscores.enabled`, which the live hotel has on. The players' names over their avatars (`showGamePlayerName`) are the game's to show. | `Game` | Off (`game.center.enabled=false`) |
| Seasonal quest calendar | `seasonalcalendar.MainWindow`, fed by `SeasonalQuestsMessage` and opened on the day's first login (`IsFirstLoginOfDay`), and its catalogue promo's daily offer (`CatalogPromo`, `GetSeasonalCalendarDailyOffer`). Ported: the campaign (advent) calendar and its doors (`views/campaign`). | `Catalog`, `Quest`, `Handshake` | Off (`seasonalQuestCalendar.enabled=false`) |
| Phone number verification | `HabboPhoneNumber`'s collect window and its minimised view, behind `sms.identity.verification.enabled`. | `Gifts` | Off (`sms.identity.verification.enabled=false`) |
| Interstitial ads | `AdManager`'s interstitials, behind `interstitials.2016.enabled`. | `Advertisement` | On, but ads only |
| New user experience | The tutorial script (`NewUserExperienceNotComplete`). Ported: the gift selection (`views/onboarding/NuxGiftSelectionView`) and the new user flow - look, name and starter room (`OnBoardingHcFlow`, `views/onboarding`); the room types, their pictures (`new.user.flow.room.image.url`) and the dice's looks (`new.user.flow.figures.male` / `.female`) are configuration - see Turbo's `docs/onboarding.md`. | `Nux` | On |
| Room competitions | The room competition window (`RoomCompetitionController`) and voting. The hotel view's competition elements ask whether the user has entered, submit a room and forward to competition rooms, and its prizes and hall of fame widgets are drawn. | `Competition`, `Navigator` | No competition running: the server never answers `RoomCompetitionInit` |

## Gaps inside ported features

| Area | Gap | Where |
|---|---|---|
| Room | Videos do not play: the client draws into one Pixi canvas, with no page element to put a player in, so the YouTube and Vimeo windows name the video's id. With no player there is no pausing or continuing, no resizing, and no playback control from the server (`YoutubeControlVideoMessage`). | `FurnitureYoutubeView`, `FurnitureVimeoView` |
| Room camera | Photo competitions (`PhotoCompetitionComposer`, `CompetitionStatusMessage`), off on the live hotel (`camera.competition.enabled=false`); taking, buying and publishing photos and room thumbnails are ported (`views/room-widgets/camera`, `RoomThumbnailCameraWidget`). | `Camera` |
| Hotel view | Every widget type and generic widget element is drawn, but not everything their buttons open: the talents promo asks for a talent track no window shows, the Habbo Way and safety quiz promos' buttons open unported windows (`showHabboWay`, `SafetyBookletController`), and nothing reopens the room competition window (`reenableRoomCompetitionWindow`). The avatar image widget has no greyed placeholder while the figure loads, and the handlers' tracking calls (`trackGoogle`, `trackEventLog`) have no receiver. What the widgets wait on from the server is under [Hotel view: Turbo and the admin panel](#hotel-view-turbo-and-the-admin-panel). | `HotelViewWidgets`, `HotelViewGenericWidget` |
| Notifications | The treasure hunt bubbles (`TreasureHuntUpdateMessage`, `TreasureHuntFailMessage`, `TreasureHuntFirstWinnerMessage`; texts `treasure_hunt.*`), and the failed emerald conversion's (`NftEmeraldConvertResultMessage`; `notification.nft.emerald_convert_failed` and `.not_in_collector`). The port has no class for any of the four, and Turbo sends none of them. | `registerNotificationHandlers` |
| Account | Email change and status, off on the live hotel (`talent.progress.emailchange.enabled=false`). | `Users` |

## Hotel view: Turbo and the admin panel

The reception's widgets are configured by `landing.view.*` external variables, which Turbo's
admin panel edits on its Hotel view page (`turbo-admin/src/pages/hotel-view`). That page puts any
widget type in slots 1-5 and the fixed widgets in the bottom slot 6, with forms for `generic`
promos, container schedules, the backgrounds and their moving objects, the shared look, and what
each fixed widget reads (its Look and widgets tab). Anything else is raw JSON on its All tab.

| Widget | Turbo | Admin panel |
|---|---|---|
| `expiringcatalogpage`, `expiringcatalogpagesmall` | Answers `GetCatalogPageWithEarliestExpiry` with the page that runs out first among those still to come (`catalog_page_expiries`), or an empty name. The page stays in the catalogue: an expiry only promotes it. | The Expiring pages tab: the pages and when they run out, each page's `landing.view.pageexpiry.page.<page>.header` / `.desc` texts and a preview of its `reception/catalog_teaser_<page>.png`. |
| `nextlimitedrarecountdown` | Works: the next active LTD series whose "On sale from" is still to come, from the published catalogue. | `next.limited.rare.countdown.widget.disabled` is a switch on the Look and widgets tab; the catalogue's limited section schedules the rare. |
| `communitygoal`, `communitygoalvsmode`, `communitygoalvsmodevote` | Plays the last goal started: progress (levels, the score to the next, the player's score and rank, time left, the prize bands), the hall of fame, and votes, counted once per player in a voting goal and answered with `CommunityVoteReceived`. Items bought from a goal's catalogue page (or each side's) are its points. | The Community goals tab: each goal's code, mode, dates, levels, prize bands and pages, its texts, its meter art previewed, and its standing. `landing.view.community.interactive` and `.catalog.target` are on the Look and widgets tab. |
| `promoarticle` | Answers `GetPromoArticles` with the visible articles within their dates, in order, ten at most. | The Articles tab: title, text, picture, button to a web page or client link, dates and order. |
| `bonusrare` | Runs the latest campaign started and not ended: credits bought (recorded under a receipt) or spent in the catalogue, as the campaign says, count towards it, and each target reached gives the furniture once. The widget is sent the player's progress after every count. | The Bonus rare tab: campaigns, what counts, and recording bought credits; the picture is on the Look and widgets tab. |
| Moving background objects | Nothing; they are client-side. | The Backgrounds tab, per background set: up to 20 objects, each its picture, type and that type's numbers. |
| The bottom slot | Nothing. | Slot 6 on the Slots tab, offering the fixed widgets the port draws there. |
| `catalogpromo`, `catalogpromosmall`, `avatarimage`, `habbomoderationpromo`, `habbowaypromo`, `roomhoppernetwork` | The Habbo Way counter is the community goal's progress. `RoomNetworkOpenConnection`, the room hopper's button, sends the player to a random room of the network, from those listed under `Turbo:Navigator:RoomNetworks:<id>`; a network with no rooms closes the connection. | `landing.view.catalog.promo.target` / `.image.uri` and the promo's texts, and `landing.view.roomhopper.network.id` / `landing.view.roomhopper.image.uri`, on the Look and widgets tab. The hotel has no `landing.view.catalogpromo.*` or `landing.view.roomhoppernetwork.*` texts, so those captions show their keys. |
| `achievementcompetition_prizes`, `achievementcompetition_hall_of_fame` | The prizes are the running goal's progress; `GetCommunityGoalHallOfFame` is answered. `ForwardToACompetitionRoom`, the hall of fame's room link, has an empty handler. | Goal prizes are the Community goals tab's prize bands. |
| `dailyquest`, and the generic widget's daily quest and concurrent-user elements | `GetDailyQuest` is answered with the quests' current quest (each campaign's first one not done), easy or hard. `GetConcurrentUsersGoalProgress` counts the players connected against `Turbo:Catalog:Reception:ConcurrentUsersGoal` (0, the default, turns it off), and `GetConcurrentUsersReward` gives its badge once. | Quests are the Content page's Quests tab; the concurrent users goal is a server setting. |
| `habbotalentspromo`, `safetyquizpromo`, and the generic widget's competition elements | `GetIsUserPartOfCompetition`, `ForwardToRandomCompetitionRoom`, `ForwardToASubmittableRoom` and `GetTalentTrack` have empty handlers, so these show nothing past their first state. | Editors for talent tracks, the safety quiz and room competitions, once those systems exist. |

## Smaller gaps the code notes

Details a ported view leaves out, with no packet or row of their own.

| Area | Left out | Where |
|---|---|---|
| Quests | The seasonal calendar's part in the quest details - closing it and forwarding to the quest's room on accept - which waits on the seasonal quest calendar above. | `QuestDetailsView` |
| Requests while disconnected | The port's `send` reports nothing, so a request the socket could not send is taken as sent: alerts such as `catalog.marketplace.private.send_failed` never show. | `catalogMarketplaceCommands`, `inventoryFurniByRoomCommands`, `paidNameChangeCommands` |
| Paid name change | The rules tip's pointer stays where its layout puts it (`BubbleController.pointerOffset`), and the preview's bubble does not take a chat style picked in the chat input and not sent yet. | `PaidNameChangeRulesTip`, `PaidNameChangeView` |
| Inventory by room | A room description longer than two lines draws over the owner line: an auto-sized text is not cut at its `height_max`. | nitro-theme's templates |
| Entering the room the user is in | The chat and the store's other room state start empty, where Flash's room desktop keeps its widgets. | `registerRoomDirectoryHandlers` |
| Wired menus | A second answer to one click on a user can still open the menu, and a furni menu's answer that comes after another furni was selected is not shown. | `RoomObjectMenuWidget` |
| Wired setup | An invalid number in a collapsed section is dropped, the darkness box's variable popups stay open when its shape changes, and the sections left collapsed are not remembered from one edit to the next. | `views/wired-setup`, `wiredCommands` |
| Jukebox | The playlist editor has no preview, play now or pause buttons, no disk colours, no note icon or author for the song playing, and a double click neither adds nor removes a disk. | `FurniturePlaylistEditorView` |
| Cursed dragon adoption | The preview of the two dragons. The widget stays hidden without it. | `CursedDragonAdoptionView` |
| Pet breeding | Placing or picking up a seed from the result window. | `BreedingResultView` |
| Furni infostand | The rarity overlay (`rarity_item_overlay_widget`), which the theme has no widget for. | `InfostandFurniView` |
| Photos on a wall | The moderator's copy of the sender's name, and the share area. | `FurnitureExternalImageView` |
| Placing furni one after another | Each ghost starts at the furni's default direction, where Flash keeps the one the last was placed in. | `infostandPlacementCommands`, `catalogPlacementCommands` |
| Trading | The preview of a collectible effect, and the larger picture of a furni: its icon shows. | `InventoryTradingItemPopup` |
| Recycler | The unknown image a deal shows among the prizes. | `CatalogRecyclerPrizesWidgetView` |
| Alerts | Closing a moderator's caution opens no Habbo Way window, and a login refused for maintenance or a closed hotel has no text of its own once disconnected. | `registerAlertDialogHandlers` |
| Hotel view | A layout of the hotel's own (`landing.view.layoutxml`): it gets the default one. | `HotelView` |
| Habbicons | The half-size previews. | `HabbiconAssetsSlice` |
| Friend bar | The dimmer over the bar during the room entry effect. | `FriendBarView` |
| Group forum settings | The labels of a disabled choice are not faded. | `GroupForumSettingsView` |

## Builds 116 to 153 of Habbo's JavaScript client

The AS3 has none of what these builds added, so the port follows the JavaScript client there. What is
left out:

| Feature | Build | What is missing | Why it can wait |
|---|---|---|---|
| Emerald marketplace | 116 | Selling an `nft_` item (`MarketplaceModel.unk_f4fb4d`, window `make_nft_marketplace_offer`), buying by product code (`UnknownClass_3034bc`), an item's emerald stats (`UnknownClass_fff556`), and the name and icon of an emerald offer (type 5): such a row shows its price alone, and buying it would take the credit route. The emerald balance and the private marketplace are ported. | Turbo has no NFT offers, so no type 5 row arrives |
| Account connections | 116 | The me menu's list of linked sign-in providers, Google and Facebook, and unlinking one (`_unmatched/UnknownClass_04e09b`, layout `me_menu_account_connections`) | A hotel that signs nobody in with either has nothing to list |
| Third-party licences | 116 | The window (`third_party_licenses`) behind the help window's link, which is drawn and does nothing | A page has its own licences, so this may never apply |
| Window focus | 136 | Telling the server that the window lost or got back the focus, and telling it again after a reconnect (`SessionDataManager.unk_0a8bec`) | Neither side has packet ids for it |
| Ctrl and a left press on a Mac | 137 | It is a right click in a text field only, not in the room or on a window | |
| The picnic show | 153 | A timed show over one room of each official hotel, which staff preview with `:picnicshow`, and its notification (`picnic`). Nor are the two things only it uses: the cinematic camera's focus on a point, and the room queue window's compact mode for spectators. | It ended at the turn of 2027 and names Habbo's own rooms |

Class names are build 116's under `scripts/prev-116/habbo-js`, and build 136's for the window focus.

## Views not yet drawn from their Flash template

Every window whose Flash layout is in the bundles draws from it through `TemplateWindow` (see
[Layout views](layout-views.md)). A view belongs here when it draws theme components and loads no
template although `scripts/habbo-js-resources` has a layout for it.

The chat bar is drawn from `chatinput_window_new` but keeps the client's own text field in
`chat_input`'s place, for the command completion the port adds to it.

No layout to convert to, so these stay hand-placed: the wired setup editor and the wired trading
frame (`views/wired-setup`, `views/wired-common`, `WiredTradingFrame` and the chest settings and
notification settings windows on it - Flash builds them in code from `UbuntuPresetManager`, and the
`wired_style_*` templates are already read by the wired styles) and the loading screen. In the
room UI, also the room ad tooltip (built with `createWindow`), the chat command suggestions (the
port's own) and `PetPortraitView` (a picture the breeding windows draw into their bitmaps).

## Not gaps

Many unused packets are protocol the port does not need:

- **The old navigator.** Its search composers (`MyRoomsSearchComposer`, `PopularRoomsSearchComposer`,
  `RoomTextSearchComposer`, ...) and results (`GuestRoomSearchResultMessage`, `OfficialRoomsMessage`,
  `PopularRoomTagsResultMessage`, `CanCreateRoomMessage`), its room ads tab (`RoomAdSearchComposer`,
  `RoomAdEventTabViewedComposer`, `RoomAdEventTabAdClickedComposer`: `MainViewCtrl`,
  `RoomAdListCtrl`), its `RoomSessionTags` (`SetRoomSessionTagsComposer`), its `My*` and
  `GuildBase*` searches and its category counts (`CategoriesWithVisitorCountMessage`). The client
  uses the new navigator.
- **The shell.** `VersionCheck`, `UniqueId`, `IdentityAccounts`, `RestoreClientMessage`, and
  `DisconnectComposer`, which `HabboCommunicationManager` sends as it closes: the client is a page,
  not an AIR shell.
- **Tracking.** Lag warnings and performance logs. The latency pings are ported
  (`latencyCommands`): `:ping` and the fps counter show them.
- **Packets this revision's Flash client registers or defines but never acts on.**
  `NoSuchFlatMessage`: both navigators' `onNoSuchFlat` are empty, so there is no error to show.
  `RedeemMarketplaceOfferCreditsComposer`: `HabboCatalog.redeemSoldMarketPlaceOffers` has no
  caller, so the own-items page has no redeem button. `GiveSupplementToPetComposer`: the pet menus'
  `give_water` and `give_light` rows are never shown, so nothing raises `RWUAM_GIVE_WATER_TO_PET` or
  `RWUAM_GIVE_LIGHT_TO_PET`. `NavigatorLiftedRoomsMessage`: `NavigatorView.createSubViews` never
  creates its `LiftView`, so the promoted-rooms strip has nowhere to draw. `CanCreateRoomEventMessage`:
  nothing sends `CanCreateRoomEventMessageComposer`, so an event is only made by buying a room ad.
  `CancelEventComposer`: the event settings window's end and cancel handlers are never wired to a
  button. `GetIsOfferGiftableComposer`: `HabboCatalog.checkGiftable` has no caller, and nothing
  listens to `IsOfferGiftableMessageEvent`. `CreditVaultStatusComposer`:
  `SessionDataManager.getCreditVaultStatus` has no caller. `WithdrawCreditVaultComposer`:
  `vault_view_xml` no longer has the withdraw button. `TradingNotOpenEventMessage`: `TradingModel`
  only logs it.
- **Packets of a later revision nothing uses.** `SetFurnitureRegionDataComposer` (nothing in
  WIN63-202610121624 sends it). `UpdateWiredComposer` is the base class the wired update composers
  extend, never sent itself. The WIRED Link window and its `WiredLinkOperationResultMessage` are
  ported (`views/wired-link`, `registerWiredLinkHandlers`).
- **The avatar editor's name change** (`avatar_name_change`, `AvatarEditorNameChangeView`). Habbo's
  JavaScript client hides the link since build 128 and has dropped the window's layouts. A name is
  changed from the own avatar menu (`NameChangeView`) or the own profile (`PaidNameChangeView`).
- **What the JavaScript builds have for themselves.** The Canvas 2D fallback and its settings texts
  (`memenu.settings.graphics.*`), the launcher's content security policy and host globals, the old
  navigator's friends-only door mode, the `tile_fxprovider_nfs` variables that can be edited in
  Habbo's own test environments, and `SelfDonationTool`'s state picker (`wired_donation_view`), which
  is compiled out.
- **Discord rich presence.** `HabboDiscordManager` and its settings (`SetDiscordPreferencesComposer`)
  drive the AIR shell's native `DiscordRichPresence`, which a page does not have.
- **The notification feed** (`notifications/feed`). `HabboNotifications` declares its
  `NotificationController` and reads it, but never creates one, so the feed items `IncomingMessages`
  adds behind `notification.feed.enabled` have nowhere to go (and the hotel sets the key false).
- **The inventory's rentables tab and achievement score.** `HabboInventory.mergeRentFurni` always
  returns true, so rented furni share the furni page and the `rentables` tab is never added.
  `achievements_score_container` is hidden in `inventory_xml`, and `onAchievementsScore` only sets
  its text's parameter, so the badges page never shows the score.
