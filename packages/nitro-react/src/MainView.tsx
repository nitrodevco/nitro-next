import { CatalogTypeEnum } from '@nitrodevco/nitro-api';
import { GetFurnitureAliasesComposer, InfoRetrieveComposer } from '@nitrodevco/nitro-packets';
import { GetTicker } from '@nitrodevco/nitro-renderer';
import { useEffect } from 'react';

import { trackEventLog } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigValue } from '#base/context/system';
import { useWindowVisibility } from '#base/hooks';

import { AvatarEditorComponent, CatalogWrapper, FriendListWrapper, InventoryComponent, MysteryBoxToolbarExtensionComponent, NavigatorComponent, NavigatorRoomEventInfoComponent, PurseComponent, RoomWrapper, ToolbarChatSettingsComponent, ToolbarOtherSettingsComponent, ToolbarSoundSettingsComponent, ToolbarWordFilterComponent, WiredChestComponent, WiredContractComponent, WiredLinkComponent, WiredMenuComponent, WiredRewardNotificationsComponent, WiredSelfDonationComponent, WiredSetupComponent, WiredTransactionsComponent, WiredUiComponent } from './components';
import { AchievementResolutionsComponent, AchievementsComponent } from './components/achievements';
import { AvatarCreationComponent } from './components/avatar-switcher';
import { TargetedOfferComponent } from './components/catalog/TargetedOfferComponent';
import { CollectiblesComponent } from './components/collectibles';
import { CursedDragonAdoptionComponent } from './components/cursed-dragon-adoption';
import { EarningsComponent } from './components/earnings';
import { GroupCreatedComponent, GroupHcRequiredComponent, GroupInfoComponent, GroupInvitationComponent, GroupInvitationSettingsComponent, GroupInviteFriendsComponent, GroupManagementComponent, GroupMembersComponent, GroupRoomInfoComponent, GroupsOverviewComponent } from './components/groups';
import { HabbiconsComponent } from './components/habbicons';
import { HelpComponent } from './components/help';
import { HotelViewComponent } from './components/hotel-view';
import { ModerationComponent } from './components/moderation';
import { EpicPopupComponent, MotdNotificationComponent } from './components/notifications';
import { OfferCenterComponent } from './components/offer-center';
import { OnboardingComponent } from './components/onboarding';
import { QuestsComponent, QuestTrackerComponent } from './components/quests';
import { RoomEffectsWidget } from './components/room/widgets/effects/RoomEffectsWidget';
import { RoomSettingsWidget } from './components/room/widgets/room-settings';
import { SpecialItemsComponent } from './components/special-items';
import { UserProfileComponent } from './components/user-profile';
import { registerHandlers } from './handlers';
import { useRegisterHandlers } from './hooks';
import { Box, ModalLayer, TooltipLayer, WindowLayer } from './theme';
import { loadBackgroundLibraries } from './utils';
import { PaidNameChangeView } from './views/avatar-editor/PaidNameChangeView';
import { AvatarSwitcherView } from './views/avatar-switcher/AvatarSwitcherView';
import { BadgeLeaderboardView } from './views/badge-leaderboard/BadgeLeaderboardView';
import { CampaignCalendarView } from './views/campaign/CampaignCalendarView';
import { MallOfferMinimizedView } from './views/catalog/targeted-offers/MallOfferMinimizedView';
import { TargetedOfferMinimizedView } from './views/catalog/targeted-offers/TargetedOfferMinimizedView';
import { ClientModuleAvatarOverlaysView } from './views/client-modules/ClientModuleAvatarOverlaysView';
import { ClientModuleWindowsView } from './views/client-modules/ClientModuleWindowsView';
import { DailyTasksView } from './views/daily-tasks/DailyTasksView';
import { GamesMainView } from './views/game-center/GamesMainView';
import { GroupForumDialogs } from './views/group-forums/GroupForumDialogs';
import { GroupForumView } from './views/group-forums/GroupForumView';
import { HabboPagesView } from './views/habbo-pages/HabboPagesView';
import { NameChangeView } from './views/help/NameChangeView';
import { HintArrowView } from './views/hints/HintArrowView';
import { MessengerView } from './views/messenger/MessengerView';
import { ClubGiftNotificationView } from './views/notifications/ClubGiftNotificationView';
import { NewFeatureNotificationsView } from './views/notifications/NewFeatureNotificationView';
import { NotificationPopupsView } from './views/notifications/NotificationPopupsView';
import { NotificationsExtensionAnchor } from './views/notifications/NotificationsExtensionAnchor';
import { NotificationsView } from './views/notifications/NotificationsView';
import { SafetyLockedNotificationView } from './views/notifications/SafetyLockedNotificationView';
import { NoobLobbyOfferView } from './views/onboarding/NoobLobbyOfferView';
import { NuxGiftSelectionView } from './views/onboarding/NuxGiftSelectionView';
import { ActivityPointsView } from './views/purse/ActivityPointsView';
import { PurseTemplateView } from './views/purse/PurseTemplateView';
import { RewardTrackPremiumConfirmationView } from './views/reward-track/RewardTrackPremiumConfirmationView';
import { RewardTrackView } from './views/reward-track/RewardTrackView';
import { CameraPhotoLabView } from './views/room-widgets/camera/CameraPhotoLabView';
import { CameraView } from './views/room-widgets/camera/CameraView';
import { PhotoPurchaseConfirmationView } from './views/room-widgets/camera/PhotoPurchaseConfirmationView';
import { RoomChatInputView } from './views/room-widgets/chat-input/RoomChatInputView';
import { PetTrainingView } from './views/room-widgets/pet-training/PetTrainingView';
import { ExtensionInspectorView } from './views/system/ExtensionInspectorView';
import { SystemDialogsView } from './views/system/SystemDialogsView';
import { TemplatePreviewView } from './views/system/TemplatePreviewView';
import { ViewErrorBoundaries } from './views/system/ViewErrorBoundary';
import { ClubDiscountPromoView } from './views/toolbar/ClubDiscountPromoView';
import { ToolbarExtensionsBox } from './views/toolbar/ToolbarExtensionsBox';
import { ToolbarTransitionsView } from './views/toolbar/ToolbarTransitionsView';
import { ToolbarView } from './views/toolbar/ToolbarView';
import { VipQuestsPromoView } from './views/toolbar/VipQuestsPromoView';

/** How long after the client comes up the closed windows' libraries start loading: login's own downloads go first. */
const BACKGROUND_LOAD_DELAY_MS = 3000;

/**
 * The client once `NitroView` shows it. Only once the whole tree is mounted does it ask for the user
 * info and furni aliases and let the packets queued meanwhile through.
 */
export const MainView = () => {
    const { setReady, send } = useWebSocketContext();
    const maxFPS = useConfigValue<number>('fps.limit') ?? 60;
    const { isWindowVisible: isMessengerVisible } = useWindowVisibility('messenger');

    // Attached before the effect below lets the queued packets through.
    useRegisterHandlers(registerHandlers);

    useEffect(() => {
        GetTicker().maxFPS = maxFPS;
    }, [ maxFPS ]);

    /*
     * Effects run children first, so by the time this one runs every listener in the tree below, and
     * the handlers registered above, is attached. Only then are the packets that arrived while the
     * UI was mounting let through.
     */
    useEffect(() => {
        send(new InfoRetrieveComposer({}));
        // `onAuthenticationOK` logs the login, then asks for the furni aliases right after the user object.
        trackEventLog(send, 'Login', 'socket', 'client.auth_ok');
        send(new GetFurnitureAliasesComposer({}));
        setReady();
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => void loadBackgroundLibraries(), BACKGROUND_LOAD_DELAY_MS);

        return () => clearTimeout(timer);
    }, []);

    return (
        <>
            <ViewErrorBoundaries>
                <RoomWrapper />
                <HotelViewComponent />
                {/*
                 * The hint arrow at an element of the room's desktop (context 0): over the room,
                 * under every window.
                 */}
                <HintArrowView context={0} />
            </ViewErrorBoundaries>
            {/* Window context 1's desktop: every window is drawn and ordered in here. */}
            <WindowLayer>
                <ViewErrorBoundaries>
                    {/* What client modules draw over the avatars: over the room, under every window. */}
                    <ClientModuleAvatarOverlaysView />
                    {/*
                     * A 192 wide list, 3 from the desktop's right edge (`extension_grid`). Each
                     * docked window keeps its own x (0, or -38 for the purse; the 195 wide ones
                     * overhang on the right), so the box takes the purse's 38 in as padding to keep
                     * the purse inside the box it is hit-tested in.
                     */}
                    <Box layout={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        marginRight: 3,
                        width: 230,
                        paddingLeft: 38,
                        flex: 1,
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                    }}
                    >
                        <PurseTemplateView />
                        {/* The cinematic camera leaves nothing docked but the purse. */}
                        <ToolbarExtensionsBox>
                            <Box layout={{
                                flex: 1,
                                flexDirection: 'column',
                                alignItems: 'flex-start',
                                width: 192,
                            }}
                            >
                                <ActivityPointsView />
                                {/* `club_promo` (priority 10) docks above the targeted offer (13); `vip_quests` (10) detaches it and docks there. */}
                                <ClubDiscountPromoView />
                                <VipQuestsPromoView />
                                {/* The targeted offer's or the Habbo Mall offer's, whichever is up. */}
                                <TargetedOfferMinimizedView />
                                <MallOfferMinimizedView />
                                <SafetyLockedNotificationView />
                                <ClubGiftNotificationView />
                                <NewFeatureNotificationsView />
                            </Box>
                            {/*
                             * `mystery_box` docks at the column's end as the first room opens,
                             * before the banner and event card.
                             */}
                            <MysteryBoxToolbarExtensionComponent />
                            {/* The group banner docks before the event card and the quest tracker. */}
                            <GroupRoomInfoComponent />
                            {/*
                             * The room's event card docks under the group banner and over the quest
                             * trackers.
                             */}
                            <NavigatorRoomEventInfoComponent />
                            <QuestTrackerComponent />
                        </ToolbarExtensionsBox>
                        <NotificationsExtensionAnchor />
                    </Box>
                    <AvatarEditorComponent />
                    <TemplatePreviewView />
                    <ExtensionInspectorView />
                    <CatalogWrapper catalogType={CatalogTypeEnum.Normal} />
                    <CatalogWrapper catalogType={CatalogTypeEnum.BuildersClub} />
                    <InventoryComponent />
                    <FriendListWrapper />
                    <NavigatorComponent />
                    {isMessengerVisible && <MessengerView />}
                    {/*
                     * Room settings is the navigator's, not the room's: it also edits a room you are
                     * not in.
                     */}
                    <RoomSettingsWidget />
                    <PurseComponent />
                    <WiredSetupComponent />
                    <WiredUiComponent />
                    <WiredMenuComponent />
                    <WiredLinkComponent />
                    <WiredChestComponent />
                    <WiredContractComponent />
                    <WiredTransactionsComponent />
                    <WiredSelfDonationComponent />
                    <WiredRewardNotificationsComponent />
                    <EarningsComponent />
                    <AchievementsComponent />
                    <AchievementResolutionsComponent />
                    <QuestsComponent />
                    <SpecialItemsComponent />
                    <CursedDragonAdoptionComponent />
                    <HelpComponent />
                    <ModerationComponent />
                    <GroupInfoComponent />
                    <GroupMembersComponent />
                    <GroupsOverviewComponent />
                    <GroupInvitationComponent />
                    <GroupInvitationSettingsComponent />
                    <GroupInviteFriendsComponent />
                    <GroupManagementComponent />
                    <GroupCreatedComponent />
                    <GroupHcRequiredComponent />
                    <GroupForumView />
                    <GroupForumDialogs />
                    <CameraView />
                    <CameraPhotoLabView />
                    <PhotoPurchaseConfirmationView />
                    <DailyTasksView />
                    <BadgeLeaderboardView />
                    <GamesMainView />
                    <RewardTrackView />
                    <RewardTrackPremiumConfirmationView />
                    <NoobLobbyOfferView />
                    <NuxGiftSelectionView />
                    <CampaignCalendarView />
                    <HabboPagesView />
                    <PetTrainingView />
                    <NameChangeView />
                    <PaidNameChangeView />
                    <AvatarSwitcherView />
                    <ClientModuleWindowsView />
                    <UserProfileComponent />
                    <CollectiblesComponent />
                    <HabbiconsComponent />
                    <OfferCenterComponent />
                    <TargetedOfferComponent />
                    <ToolbarView />
                    <ToolbarOtherSettingsComponent />
                    <ToolbarSoundSettingsComponent />
                    <ToolbarChatSettingsComponent />
                    <ToolbarWordFilterComponent />
                    {/* Drawn after the toolbar because it sits inside it when it fits; it renders nothing outside a room. */}
                    <RoomChatInputView />
                    {/*
                     * A window on this desktop, activated when it opens: over the toolbar and the
                     * chat input, which it sits beside.
                     */}
                    <RoomEffectsWidget />
                    <NotificationsView />
                    <MotdNotificationComponent />
                    <EpicPopupComponent />
                    <NotificationPopupsView />
                    <SystemDialogsView />
                    {/* Context 3: every `ModalDialog` is moved in here, over the windows and their popups. */}
                    <ModalLayer />
                    {/* Desktop 2: the pictures `animateToIcon` flies into the toolbar, over every window. */}
                    <ToolbarTransitionsView />
                    {/* The hint arrow at an element of this desktop (context 1), over every window. */}
                    <HintArrowView context={1} />
                    <TooltipLayer />
                </ViewErrorBoundaries>
            </WindowLayer>
            {/* The new user flow, and making another avatar: over the whole client while they run. */}
            <ViewErrorBoundaries>
                <OnboardingComponent />
                <AvatarCreationComponent />
            </ViewErrorBoundaries>
        </>
    );
};
