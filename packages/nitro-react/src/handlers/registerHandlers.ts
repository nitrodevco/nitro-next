import { WebSocketConnection } from '#base/context/communication';
import { roomContentConnection } from '#base/context/room';

import { registerAchievementHandlers, registerAchievementResolutionHandlers } from './achievements';
import { registerCampaignHandlers } from './campaign';
import { bridgeRecyclerRoomSession, registerCatalogRecyclerHandlers, registerCatalogRentHandlers, registerCatalogVoucherHandlers, registerTargetedOfferHandlers } from './catalog';
import { registerClientModuleHandlers } from './client-modules';
import { bridgeCollectiblesInventoryAndPurse, registerCollectiblesHandlers } from './collectibles';
import { registerCursedDragonAdoptionHandlers } from './cursed-dragon-adoption';
import { registerDailyTasksHandlers } from './daily-tasks';
import { registerEarningsHandlers } from './earnings';
import { registerGameCenterHandlers } from './game-center';
import { registerGameTokensHandlers } from './game-tokens';
import { registerBadgeLeaderboardHandlers, registerGroupForumHandlers, registerGroupHandlers, registerGroupsOverviewHandlers } from './groups';
import { registerHabbiconHandlers } from './habbicons';
import { registerHelpHandlers } from './help';
import { registerElementPointerHandlers } from './hints';
import { registerInventoryBadgesHandlers, registerInventoryBotsHandlers, registerInventoryFurniByRoomHandlers, registerInventoryFurniHandlers, registerInventoryMarketplaceHandlers, registerInventoryPetsHandlers, registerInventoryTradingHandlers, registerInventoryUnseenHandlers } from './inventory';
import { registerModerationHandlers, registerModerationIssueHandlers, registerNewModerationToolHandlers } from './moderation';
import { registerNavigatorHandlers, registerRaidProtectionHandlers, registerRoomQueueHandlers } from './navigator';
import { registerNotificationHandlers, registerSingularNotificationHandlers } from './notifications';
import { bridgeOfferCenter, registerOfferCenterHandlers } from './offer-center';
import { registerQuestHandlers } from './quests';
import { registerRewardTrackHandlers } from './reward-track';
import {
    registerCameraHandlers,
    registerRoomAreaHideHandlers,
    registerRoomBadgeDisplayHandlers,
    registerRoomBotHandlers,
    registerRoomBuildersClubHandlers,
    registerRoomChatHandlers,
    registerRoomCinematicHandlers,
    registerRoomConfigurationItemsHandlers,
    registerRoomCraftingHandlers,
    registerRoomCustomUserNotificationHandlers,
    registerRoomDataHandlers,
    registerRoomDimmerHandlers,
    registerRoomDirectoryHandlers,
    registerRoomDoorbellHandlers,
    registerRoomFloorPlanHandlers,
    registerRoomFriendFurniHandlers,
    registerRoomFriendRequestHandlers,
    registerRoomFurnitureHandlers,
    registerRoomFurnitureLabelHandlers,
    registerRoomGenericErrorHandlers,
    registerRoomGuildFurniHandlers,
    registerRoomInfostandHandlers,
    registerRoomJukeboxHandlers,
    registerRoomLinkHandlers,
    registerRoomMappingHandlers,
    registerRoomMysteryBoxHandlers,
    registerRoomPermissionsHandlers,
    registerRoomPetHandlers,
    registerRoomPetPackageHandlers,
    registerRoomPollHandlers,
    registerRoomPresentHandlers,
    registerRoomPurchasableClothingHandlers,
    registerRoomQuizHandlers,
    registerRoomRentableSpaceHandlers,
    registerRoomSettingsHandlers,
    registerRoomSpamWallHandlers,
    registerRoomThumbnailCameraHandlers,
    registerRoomUserHandlers,
    registerRoomVariableFxHandlers,
    registerRoomWiredVisualizationHandlers,
    registerRoomYoutubeHandlers,
} from './room';
import { bridgeSoundManager, registerSoundManagerHandlers } from './sound';
import { registerSpecialItemsHandlers } from './special-items';
import { registerBugReportHandlers, registerClientErrorHandlers, registerFurnitureDataHandlers, registerHotelViewHandlers, registerLatencyHandlers, registerTrackingHandlers } from './system';
import { registerAvatarEditorHandlers, registerAvatarEffectsHandlers, registerChatCommandHandlers, registerFriendBarHandlers, registerMessengerHandlers, registerOnboardingHandlers, registerPaidNameChangeHandlers, registerPurseHandlers, registerUserInfoHandlers, registerUserSocialHandlers, registerWordFilterHandlers } from './user';
import { registerProfileHandlers } from './user-profile';
import { bridgeWiredRoomLifecycle, registerWiredEnvironmentHandlers, registerWiredLinkHandlers, registerWiredMenuHandlers, registerWiredPermissionsHandlers, registerWiredSetupHandlers, registerWiredUiHandlers, registerWiredVariableLeaderboardHandlers, registerWiredVariablesHandlers, registerWiredWebApiKeyHandlers } from './wired';
import { bridgeWiredTradingLifecycle, registerSelfDonationHandlers, registerWiredChestHandlers, registerWiredContractHandlers, registerWiredTradeHandlers, registerWiredTransactionHandlers, registerWiredTransactionNotificationHandlers } from './wired-trading';

/**
 * Every packet handler that lives as long as the connection, registered once. The stores they
 * write to are app-wide singletons, so none of them depends on where in the tree it is mounted.
 *
 * Room first, then the navigator, then the account: when one packet has several listeners they
 * run in this order, which is the order the old hook tree subscribed them in.
 *
 * Returns one unsubscribe for all of them.
 */
export const registerHandlers = (socket: WebSocketConnection) => {
    // The room's content handlers, kept by packet too: a client module's secondary room is fed through them.
    const roomContent = roomContentConnection(socket);
    const unsubscribes = [
        registerHotelViewHandlers(socket),
        registerOnboardingHandlers(socket),
        registerRoomAreaHideHandlers(socket),
        registerRoomBuildersClubHandlers(socket),
        registerRoomChatHandlers(socket),
        registerRoomConfigurationItemsHandlers(socket),
        registerRoomDataHandlers(socket),
        registerRoomDirectoryHandlers(socket),
        registerRoomDoorbellHandlers(socket),
        registerRoomFurnitureHandlers(roomContent),
        registerRoomFurnitureLabelHandlers(socket),
        registerRoomMappingHandlers(roomContent),
        registerRoomFloorPlanHandlers(socket),
        registerRoomPermissionsHandlers(socket),
        registerRoomPetHandlers(socket),
        registerRoomPetPackageHandlers(socket),
        registerRoomSpamWallHandlers(socket),
        registerCameraHandlers(socket),
        registerRoomThumbnailCameraHandlers(socket),
        registerRoomPollHandlers(socket),
        registerRoomCustomUserNotificationHandlers(socket),
        registerRoomQuizHandlers(socket),
        registerRoomSettingsHandlers(socket),
        registerRoomFriendFurniHandlers(socket),
        registerRoomFriendRequestHandlers(socket),
        registerRoomInfostandHandlers(socket),
        registerRoomBotHandlers(socket),
        registerRoomUserHandlers(roomContent),
        registerRoomVariableFxHandlers(socket),
        registerRoomWiredVisualizationHandlers(socket),
        registerRoomCinematicHandlers(socket),
        // Furniture dialogs: a payload for a dialog that is not open is dropped by the store.
        registerRoomBadgeDisplayHandlers(socket),
        registerRoomCraftingHandlers(socket),
        registerRoomDimmerHandlers(socket),
        registerRoomGenericErrorHandlers(socket),
        registerRoomGuildFurniHandlers(socket),
        registerRoomJukeboxHandlers(socket),
        // The sound manager: trax music, the room's jukebox or sound machine, the sound blocks and the volumes.
        registerSoundManagerHandlers(socket),
        bridgeSoundManager(),
        registerRoomLinkHandlers(socket),
        registerRoomMysteryBoxHandlers(socket),
        registerRoomPresentHandlers(socket),
        registerRoomPurchasableClothingHandlers(socket),
        registerRoomRentableSpaceHandlers(socket),
        registerRoomYoutubeHandlers(socket),
        registerNavigatorHandlers(socket),
        // `RaidProtectionSettingsController`, after the navigator handlers whose current room it checks.
        registerRaidProtectionHandlers(socket),
        registerRoomQueueHandlers(socket),
        // The server's own bubbles and alerts, after the room and navigator listeners that may raise one.
        registerNotificationHandlers(socket),
        // The MOTD, club gift and safety lock windows. `HabboAlertDialogManager`'s alerts are up before the login (`NitroView`).
        registerSingularNotificationHandlers(socket),
        registerUserInfoHandlers(socket),
        // Turbo's `client.modules`, after the user info handlers that keep the accepted extensions.
        registerClientModuleHandlers(socket),
        registerChatCommandHandlers(socket),
        registerUserSocialHandlers(socket),
        registerProfileHandlers(socket),
        // Groups: the details cache the infostand also reads, and every group window's own answers.
        registerGroupHandlers(socket),
        registerGroupsOverviewHandlers(socket),
        // The group forums' unread count, polled for the me menu.
        registerGroupForumHandlers(socket),
        // `DailyTasksController`, a component of the quest engine.
        registerDailyTasksHandlers(socket),
        // `BadgeLeaderboardController`, a component of the groups manager.
        registerBadgeLeaderboardHandlers(socket),
        registerAvatarEffectsHandlers(socket),
        registerAvatarEditorHandlers(socket),
        // Build 116's paid name change, which the avatar editor manager makes.
        registerPaidNameChangeHandlers(socket),
        registerMessengerHandlers(socket),
        registerFriendBarHandlers(socket),
        registerPurseHandlers(socket),
        // The account's own word filter, whose list the settings window asks for when it opens.
        registerWordFilterHandlers(socket),
        // The catalogue's voucher answers - alerts only, whichever catalogue window is open.
        registerCatalogVoucherHandlers(socket),
        // The furnidata again when a catalogue publish says it changed, once for both catalogue windows.
        registerFurnitureDataHandlers(socket),
        // `HabboTracking`'s latency test: a ping every `latencytest.interval` ms, the round trip `:ping` shows.
        registerLatencyHandlers(socket),
        // The rest of `HabboTracking`: performance, frame rate and chat lag reports, the room's `ClientPerformance`.
        registerTrackingHandlers(socket),
        registerBugReportHandlers(),
        registerClientErrorHandlers(),
        // The vault's income rewards (`EarningsController`), after the wallet whose duckets its claims weigh.
        registerEarningsHandlers(socket),
        // `HabboCatalog`'s session-long parts outside the catalogue window: the special items
        // display's claim, the snowwar token offers, and the offer centre (built with the club centre).
        registerSpecialItemsHandlers(socket),
        // The cursed dragon adoption's claim (`CursedDragonAdoptionController`).
        registerCursedDragonAdoptionHandlers(socket),
        registerGameTokensHandlers(socket),
        // `HabboGameManager`: the games window, its directory and lobby messages and the account game status.
        registerGameCenterHandlers(socket),
        registerOfferCenterHandlers(socket),
        bridgeOfferCenter(),
        // The targeted offers (`OfferController`): asked for once the user object is in.
        registerTargetedOfferHandlers(socket),
        // The rent and buyout confirmation the infostand and the inventory open.
        registerCatalogRentHandlers(socket),
        // Wired: the setup dialog, the room's wired environment, the variables cache and the permissions.
        registerWiredSetupHandlers(socket),
        registerWiredEnvironmentHandlers(socket),
        // After the environment's, whose inputs it settles by: the windows wired open, and their editor.
        registerWiredUiHandlers(socket),
        registerWiredVariableLeaderboardHandlers(socket),
        registerWiredVariablesHandlers(socket),
        registerWiredPermissionsHandlers(socket),
        // The variables web api addon's generated keys.
        registerWiredWebApiKeyHandlers(socket),
        // The wired menu, after the permissions it reacts to.
        registerWiredMenuHandlers(socket),
        bridgeWiredRoomLifecycle(),
        // Wired trading: chests (after the furni handlers, whose data they read), contracts, trades, transactions, rewards, self donation.
        registerWiredChestHandlers(socket),
        // The WIRED Link window (after the furni handlers too: it reads the Link's owner).
        registerWiredLinkHandlers(socket),
        registerWiredContractHandlers(socket),
        registerWiredTradeHandlers(socket),
        registerWiredTransactionHandlers(socket),
        registerWiredTransactionNotificationHandlers(socket),
        registerSelfDonationHandlers(socket),
        bridgeWiredTradingLifecycle(socket),
        registerInventoryFurniHandlers(socket),
        // Build 116's By Room tab of the inventory (`UnknownClass_8f8603`).
        registerInventoryFurniByRoomHandlers(socket),
        registerInventoryBadgesHandlers(socket),
        registerAchievementHandlers(socket),
        registerAchievementResolutionHandlers(socket),
        // `RewardTrackController`, a component of the quest engine: the tracks the server sends unasked.
        registerRewardTrackHandlers(socket),
        // `HabboCampaigns`, a component of the toolbar: the campaign calendar the server sends unasked.
        registerCampaignHandlers(socket),
        registerQuestHandlers(socket),
        registerInventoryPetsHandlers(socket),
        registerInventoryBotsHandlers(socket),
        registerInventoryUnseenHandlers(socket),
        // The user-to-user trade, after the furni list whose locks its item lists re-read.
        registerInventoryTradingHandlers(socket),
        // The inventory's marketplace model (`MarketplaceModel`) and the catalogue's recycler (`RecyclerLogic`,
        // which the inventory reaches too), with the room session ending that empties the recycler.
        registerInventoryMarketplaceHandlers(socket),
        registerCatalogRecyclerHandlers(socket),
        bridgeRecyclerRoomSession(),
        // The habbicon controller (`HabbiconController`, a component `HabboCatalog` attaches for the session).
        registerHabbiconHandlers(socket),
        registerHelpHandlers(socket),
        // `ElementPointerHandler`: the server's hint arrow (`HintManager`).
        registerElementPointerHandlers(socket),
        // `ModerationManager`'s message handler: a moderator's tool.
        registerModerationHandlers(socket),
        // Its call for help queue and room visits.
        registerModerationIssueHandlers(socket),
        // `NewModerationTool`, which every user has: an easter egg, not a moderator's tool.
        registerNewModerationToolHandlers(socket),
        // The collectibles hub (`CollectiblesController`, attached for the session), after the inventory and wallet it reads.
        registerCollectiblesHandlers(socket),
        bridgeCollectiblesInventoryAndPurse(socket),
    ];

    return () => {
        for (const unsubscribe of unsubscribes) unsubscribe();
    };
};
