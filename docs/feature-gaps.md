# Feature gaps

What the port does not do yet, as of client revision `WIN63-202610201032-107964540` and Habbo's
JavaScript client build 147: whole systems with no window, and gaps inside otherwise ported
features. Use it to pick work, and to tell a missing feature from a bug before debugging something
that was never built.

Checked against the Flash client package by package on 2026-10-25: every text key and layout a
Flash package uses that the port never names was looked at by hand. Checked again on 2026-12-10
against the packet coverage, the client's own notes, the code behind each row and Turbo at
`3d7e16e` (2026-12-10) for what the server answers; the AS3 was not at hand for that pass. A gap
with no packet, text or layout of its own can still be missing from the list. Update it when a gap
is closed or found.

## How the list is made

Check each source again after a revision bump or a feature port:

- **Packet coverage.** `node tools/packet-coverage.mjs` lists, by feature area, the incoming
  messages nothing in the client listens to and the outgoing composers nothing sends: on
  2026-12-17, 73 of 630 incoming and 89 of 620 outgoing. A packet counts as used when its class
  name appears in the client's source, so a registered listener that does nothing still counts. One
  the manifest names and the port has no class for is not counted at all.
- **The port's own notes.** Views, stores and handlers state what they leave out; search the
  client for `not ported` and `Not ported:`. The ones with no row of their own are under
  [Smaller gaps the code notes](#smaller-gaps-the-code-notes). A note can outlive its gap: check
  the code it names before trusting it (see [Refactoring](refactoring.md#open)).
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
| Name change | The avatar editor's `avatar_name_change` (`AvatarEditorNameChangeView`, behind `premium.name.change.enabled`). Its layouts (`avatar_editor_name_change`, `avatar_editor_name_change_item`) are only in the AS3's embedded assets: Habbo's JavaScript client dropped them, so the `habbo-avatar-editor-com` template bundle built from its library has neither. In Flash the window only checks a name - `select_name_button` has no handler. Ported: the own avatar menu's name change window (`NameChangeView`, `commands/user/nameChangeCommands.ts`). Since build 116 the button also shows once the server offers a paid name change, and opens that window (`PaidNameChangeView`, `paidNameChangeCommands.ts`); without an offer it shows only with `premium.name.change.enabled`, and opens nothing. | `Avatar` | Off (`premium.name.change.enabled` is not set) |

## Gaps inside ported features

| Area | Gap | Where |
|---|---|---|
| Room | YouTube playback control from the server (`YoutubeControlVideoMessage`). | `FurnitureYoutubeView` |
| Room camera | Photo competitions (`PhotoCompetitionComposer`, `CompetitionStatusMessage`), off on the live hotel (`camera.competition.enabled=false`); taking, buying and publishing photos and room thumbnails are ported (`views/room-widgets/camera`, `RoomThumbnailCameraWidget`). | `Camera` |
| Hotel view | Every widget type and generic widget element is drawn, but not everything their buttons open: the talents promo asks for a talent track no window shows, the Habbo Way and safety quiz promos' buttons open unported windows (`showHabboWay`, `SafetyBookletController`), and nothing reopens the room competition window (`reenableRoomCompetitionWindow`). The avatar image widget has no greyed placeholder while the figure loads, and the handlers' tracking calls (`trackGoogle`, `trackEventLog`) have no receiver. What the widgets wait on from the server is under [Hotel view: Turbo and the admin panel](#hotel-view-turbo-and-the-admin-panel). | `HotelViewWidgets`, `HotelViewGenericWidget` |
| Notifications | The treasure hunt bubbles (`TreasureHuntUpdateMessage`, `TreasureHuntFailMessage`, `TreasureHuntFirstWinnerMessage`; texts `treasure_hunt.*`), and the failed emerald conversion's (`NftEmeraldConvertResultMessage`; `notification.nft.emerald_convert_failed` and `.not_in_collector`). The port has no class for any of the four, and Turbo sends none of them. | `registerNotificationHandlers` |
| Account | Email change and status, off on the live hotel (`progress.emailchange.enabled=false`). | `Users` |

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

## Client build 116

What Habbo's JavaScript client added in build 116 that the port does not follow yet. Where the
whole port of that build stands - what is done, with its shortfalls, the classes and packets of
each feature left, and how one is ported - is in [client build 116](client-build-116.md).

| Feature | What the build adds | Layouts |
|---|---|---|
| Emerald marketplace | Offers priced in emeralds (type 5, read but not shown beyond the price line): selling an `nft_` item, buying by product code, emerald item stats and balance. The private marketplace and the offer source filter are ported. | `make_nft_marketplace_offer` |
| Account connections | The me menu's list of linked sign-in providers. | `me_menu_account_connections` |
| Third-party licences | A link in the help window and the window it opens. A page has its own licences, so this may never apply. | `topics_flow_help`, `third_party_licenses` |

## Client build 128

Build 128's changes over build 116 that apply to a page are followed: the rebuilt paid name change,
the private marketplace's search, sort and recall all, the make offer friend search, the pets'
location filter and holidays, the worn collectible cards, the furni area menu's units, the habbicon
price rows, the link guards and the renderer's fixes. What each changed, where the port has it and
what was left out is in [client build 128](client-build-128.md).

## Client build 135

Build 135's changes that apply to a page are followed: the chooser rows' highlight of their object
in the room and the user infostand's collectible footer. The Canvas 2D renderer fallback is not; see
[client build 135](client-build-135.md).

## Client build 136

Build 136's changes that apply to a page are followed: furni names and texts in the language `:lang`
activates, searches that match a name's original and its Turkish case, and the build's small fixes,
song disks named by their song among them. Two are not: the old navigator's friends-only door mode,
as the old navigator is not ported, and sending the window's blur state again after a reconnect,
whose composers Turbo has no header ids for. See [client build 136](client-build-136.md).

## Client build 137

Build 137's changes that apply to a page are followed: a jukebox and sound machines playing beside
each other, the right-click menu of text fields, and the build's small fixes. Its changes to the
marketplace's emerald offers and the old navigator are not, as neither is ported. See
[client build 137](client-build-137.md).

## Client build 140

Build 140's changes are followed: the groups window and invitations, the windows, context menu
options, camera and sounds of wired, and its new boxes. What it has compiled out or never sends is
not. See [client build 140](client-build-140.md).

## Client build 145

Build 145's changes are followed: claiming a product from a new-feature notification, the options of
`:screenshot`, and its fixes to typing, the chat style menu, `:roomid` and entering the same room
again. Its GPU darkness for wired's camera is not, as the port's darkness is already a filter. See
[client build 145](client-build-145.md).

## Client build 147

Build 147's changes are followed: the setting that skips the warning before a room's own windows,
with its question and UI flag 4, the warning held back for a minute after leaving a room with it
up, and screenshots coloured by the room's dimmer and cropped by the canvas. See
[client build 147](client-build-147.md).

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
- **The handshake and shell.** `InitDiffieHandshake`, `CompleteDiffieHandshake`, `VersionCheck`,
  `UniqueId`, `IdentityAccounts`, `RestoreClientMessage`, and `DisconnectComposer`, which
  `HabboCommunicationManager` sends as it closes: the port's socket speaks plaintext and the client
  is a page, not an AIR shell.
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
  `SessionDataManager.getCreditVaultStatus` has no caller. `TradingNotOpenEventMessage`:
  `TradingModel` only logs it.
- **Packets of a later revision nothing uses.** `SetFurnitureRegionDataComposer` (nothing in
  WIN63-202610121624 sends it). `UpdateWiredComposer` is the base class the wired update composers
  extend, never sent itself. The WIRED Link window and its `WiredLinkOperationResultMessage` are
  ported (`views/wired-link`, `registerWiredLinkHandlers`).
- **Discord rich presence.** `HabboDiscordManager` and its settings (`SetDiscordPreferencesComposer`)
  drive the AIR shell's native `DiscordRichPresence`, which a page does not have.
- **The notification feed** (`notifications/feed`). `HabboNotifications` declares its
  `NotificationController` and reads it, but never creates one, so the feed items `IncomingMessages`
  adds behind `notification.feed.enabled` have nowhere to go (and the hotel sets the key false).
- **The inventory's rentables tab and achievement score.** `HabboInventory.mergeRentFurni` always
  returns true, so rented furni share the furni page and the `rentables` tab is never added.
  `achievements_score_container` is hidden in `inventory_xml`, and `onAchievementsScore` only sets
  its text's parameter, so the badges page never shows the score.
