# Server gaps

What the client implements that the Turbo development server does not answer yet: packets the
client sends that Turbo neither parses nor handles, and messages the client listens for that
Turbo never sends. On Turbo these features do nothing, or can only be checked by injecting the
server's messages into the client. Use this list to pick server work, and to tell a missing
server answer from a client bug.

[Feature gaps](feature-gaps.md) is the opposite list: what the client has not ported. A feature
can be in both, the server's half here and the client's there.

As of client revision `WIN63-202609091217-117204808` and Turbo revision `Revision20260909`:
15 packets sent and 42 listened to. Checked again on 2026-12-10 against Turbo at `3d7e16e`
(2026-12-10): the tool prints the same packets, and the hotel view and mystery box handlers
below read as described. The recycler's three requests and three answers were closed
in Turbo on 2026-12-11, and self donation's request and answer after them; they are taken out
of the tables below, as is `UserPurchasableChatStyleChanged` (sent when staff give or take a
style), and `GamePlayerValue` (Freeze sends it); the tool now prints 9 and 35. Achievement
resolutions were closed on both sides on 2026-12-17. Update the list when a gap is closed on
either side.

## How the list is made

`node tools/server-gaps.mjs <turbo-cloud checkout>` (or `TURBO_ROOT=<checkout>`) prints it; add
`--json` for the raw data. It matches the two sides by name, as the packet manifests name them
(the client's `XComposer` is Turbo's `XMessageEvent`, its `XMessage` Turbo's `XMessageComposer`),
and first compares the manifests themselves: a name or a stock id only one side has is printed
before the gaps and makes the tool exit 1. It skips `.git` and `.claude`, where agents keep worktrees of
the checkout whose copies would count as Turbo's own code.

- **Sent by the client.** Every composer whose class name appears in nitro-react. A gap is a
  header Turbo has no parser registered for (`no parser`), or a parser whose message has no
  handler (`no handler`).
- **Listened to by the client.** Every incoming message whose class name appears in nitro-react.
  A gap is a header Turbo has no serializer registered for (`no serializer`: Turbo cannot write
  the message at all), or a composer nothing in Turbo refers to outside the revision's
  registration, the message primitives and the tests (`never sent`).

Both checks are by name, not by behaviour: a packet missing from this list is wired up on both
sides, but its handler can still do less than the client expects, and a composer counts as sent
as soon as anything refers to it, even a method nothing calls. The behaviour gaps the tool cannot
see are under [Known behaviour gaps](#known-behaviour-gaps).

## Sent by the client, not handled by Turbo

Every one of these has a header in Turbo but no parser registered for it.

| Area | Packets | Client |
|---|---|---|
| Game tokens | `GetSnowWarGameTokensOffer`, `PurchaseSnowWarGameTokensOffer` | `commands/game-tokens/gameTokensCommands.ts`, `commands/game-center/gameCenterCommands.ts` |
| NFT collectibles | `ClaimNftClaims`, `NftStorePurchase`, `RedeemNftLootBox`, `ProgressTreasureHunt` | `commands/collectibles/collectiblesRewardClaimsCommands.ts`, `collectiblesPurchaseCommands.ts`, `collectiblesCommands.ts`, `commands/wired/wiredCommands.ts`, `useRoomFurnitureActionHandler` |
| NFT trading | `GetNftTradeInventory`, `AddNftToTrade`, `RemoveNftFromTrade` | `commands/inventory/inventoryTradingCommands.ts` |

`RedeemNftLootBox` is `UnknownOutgoing_41H` in Turbo's headers: Turbo knows the id but not the
packet.

The `bugreport` extension of Turbo's bug report plugin (`context/bug-report/bugReportCapture.ts`)
and the `clienterrors` extension of its client errors plugin
(`context/client-errors/clientErrorReporter.ts`) are not in the list: their packets are plugin
packets, claimed by name and given a header by the server ([packets](packets.md#plugin-packets-have-no-id-in-the-client)).

## Listened to by the client, never sent by Turbo

| Area | Messages | Turbo |
|---|---|---|
| Hotel view | `IsUserPartOfCompetition` | never sent |
| Room: chat | `SpecialSystemChat` | no serializer |
| Room: furniture | `UseObject` | never sent |
| Room: mystery boxes | `ShowMysteryBoxWait`, `CancelMysteryBoxWait`, `GotMysteryBoxPrize` | never sent |
| Room: bots | `BotSkillListUpdate` | never sent |
| Navigator | `ShowEnforceRoomCategoryDialog` | never sent |
| Catalogue | `FurniRentOrBuyoutOffer` | never sent |
| Offer centre | `OfferRewardDelivered` | never sent |
| Game tokens | `SnowWarGameTokens` | never sent |
| Game centre | `Game2GameLongData`, `Game2InArenaQueue`, `Game2UserBlocked` | never sent |
| Quests | `CitizenshipVipOfferPromoEnabled` | never sent |
| User and account | `InClientLink` (its serializer writes nothing), `EmailStatusResult` | never sent |
| Messenger | `MiniMailNew`, `MiniMailUnreadCount` | never sent |
| Notifications | `RoomMessageNotification`, `ElementPointer` (the hint arrow), `EpicPopup` | never sent |
| NFT collectibles | `CollectibleMintableItemResult`, `NftBonusItemClaimResult`, `NftRewardItemClaimResult`, `NftTransferAssetsResult` | never sent |
| NFT collectibles | `NftClaimResult`, `NftStorePurchase`, `RedeemNftLootBoxState`, `RedeemNftLootBoxResult` | no serializer |
| Trading | `TradeSilverSet`, `TradeSilverFee`, `TradingOtherNotAllowed` (never sent), `TradeNftAssets`, `TradeNftAssetInventory` (no serializer) | |

## Known behaviour gaps

Packets both sides handle where Turbo does less than the Flash client expects. Add them as they
are found.

- **A room without photos.** Turbo always says in `ConfigurationItemStates` that photos may be
  taken. What turns them off in a room on Habbo is not known, so the camera's alert never shows.
- **Hotel view requests.** `GetIsUserPartOfCompetition`, `ForwardToACompetitionRoom`,
  `ForwardToRandomCompetitionRoom`, `ForwardToASubmittableRoom` and `GetTalentTrack` are parsed
  and handled by an empty handler: Turbo has no room competitions or talent tracks, so the
  reception's competition and talents elements get no answer. The daily quest, concurrent users
  and room hopper widgets are answered.
- **Mystery box keys.** `MysteryBoxKeys` is sent once at login with no box or key colour, so
  the tracker (`mysterybox.tracker.active`) never shows one, and Turbo has no mystery box furni
  to open.
- **The recycler's slots and cost.** Turbo's `Turbo:Catalog:Recycler:NumberOfSlots` and
  `DucketCost` must equal the client's `recycler.number_of_slots` and `recycler.ducket_cost` (8
  and 10 in both). Turbo wraps the prize in the box `Turbo:Catalog:Recycler:PrizeBox` names
  (`ecotron_box`), which `FurnitureEcotronBoxWidget` opens with `PresentOpen` for the box's owner
  alone, though the card offers Open to the room's owner and to any room's controller.
- **Self donation.** Turbo answers it for a player holding `command.giveitem`, up to its
  `MaxGiveItemCount` (50) a time, where the window allows 500; anyone else is answered not
  allowed. The window still opens only on Habbo's sandbox `environment.id`s.
- **Friend bar notifications.** Turbo sends `FriendNotification`'s room event, achievement and
  quest types, but not the game ones (3 and 4), as it has no games.
- **Post-it pads bought before Turbo kept a sheet count.** Their stuff data is empty, which Turbo
  counts as one sheet and Flash (`int("")`) shows as a count of 0.
- **The MOD Tools easter egg's badges.** `NewModerationTool` asks for a badge with two codes it
  takes from the hotel alert that opened it (`RequestABadge`). Turbo gives the badge its badge
  directory lists for a code (`GetRequestableBadgeAsync`), and the development hotel lists none for
  those codes, so both are answered not fulfilled.

## Checking a client feature without the server

For a message Turbo never sends, build the frame with nitro-api's `BinaryWriter`
(`int length, short header, body`), hand it to the game socket's `onmessage` and look at the
result. Read the client's own store modules from the page with `await import('/src/context/...')`,
and run the probe against a freshly started dev server: an HMR reload splits the modules, leaving
the page two copies of each store. Check a composer the client sends by wrapping the socket's
`send` and reading the header at byte 4.
