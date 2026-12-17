import { ISimpleRoomObjectData, NoobnessLevelEnum, RoomObjectCategoryEnum, RoomObjectUserType, RoomWidgetUpdateRoomObjectEvent } from '@nitrodevco/nitro-api';
import { ReactNode, useEffect, useState } from 'react';

import { useHintActions } from '#base/context/hints';
import { useOwnRoomObjectId, useRoom, useRoomBotsActions, useRoomFurnitureContextMenu, useRoomIsPlayingGame, useRoomIsSpectating, useRoomObjectIdByWebId, useRoomStore } from '#base/context/room';
import { useUserStore } from '#base/context/user';
import { useWiredEnvironmentActions, useWiredStore } from '#base/context/wired';
import { useHintTarget, useRoomEventDispatcher } from '#base/hooks';
import { FurnitureContextMenuView } from '#base/views/room-widgets/furniture/FurnitureContextMenuView';
import { DecorateModeBubbleView } from '#base/views/room-widgets/object-menu/DecorateModeBubbleView';
import { InfoBubbleAvatarView } from '#base/views/room-widgets/object-menu/InfoBubbleAvatarView';
import { InfoBubbleOwnAvatarView } from '#base/views/room-widgets/object-menu/InfoBubbleOwnAvatarView';
import { InfoBubbleRentableBotView } from '#base/views/room-widgets/object-menu/InfoBubbleRentableBotView';
import { answerWiredUserMenu, holdWiredUserMenu, NO_WIRED_USER_MENU, wiredFurniMenuId, WiredUserMenuState } from '#base/wired';

import { RoomObjectMenuBubble } from './RoomObjectMenuBubble';
import { RoomObjectMenuFriendNames } from './RoomObjectMenuFriendNames';
import { RoomObjectMenuNameBubble } from './RoomObjectMenuNameBubble';
import { RoomObjectMenuPet } from './RoomObjectMenuPet';
import { RoomObjectMenuWiredFurni, RoomObjectMenuWiredUser } from './RoomObjectMenuWired';

/** `setAvatarHightlightTimer`'s `Timer(5000)`. */
const AVATAR_HIGHLIGHT_MS = 5000;

/**
 * Everything that sits over a room object - `AvatarInfoWidget` and the furniture context menus.
 *
 * Selecting a unit opens its menu: your own, another user's, a pet's or a rentable bot's; a plain
 * bot only ever gets its name. Hovering shows a name bubble, but not while a menu is up. While you
 * decorate, your own avatar carries the decorate bubble instead of a menu. Friends wear a name tag
 * of their own when they come in (`RoomObjectMenuFriendNames`).
 *
 * While the room's wired listens for clicks on users (`hasClickUserWired`), a unit's menu is held
 * back (`maybeSetupMenuView`) until the server answers the reported click
 * (`WIRED_USER_CLICK_HANDLED`) with `openMenu` for that same unit (`onUserClickHandledEvent`). Build 140
 * answers with options of the room's own, shown in its place (`RoomObjectMenuWiredUser`), and holds back
 * a plain bot's name as well; a furni that was clicked may get such options too, over any menu of its own.
 * A spectator (`isSpectatorMode`) gets none of the unit parts: Flash does not create the avatar
 * info widget for them, only the furniture context menu.
 * While the room is playing a game - a game arena, or wired click settings that make it one
 * (`isGameMode`: `RoomEngine.getActiveRoomIsPlayingGame`) - users, pets and rentable bots open no
 * menu at all.
 *
 * The own name bubble of a room entry is highlighted (`§_-N2P§`): registered as the `avatar` hint target
 * with the arrow shown at it (`registerHintWindow("avatar", view.window)`, `showHint("avatar")`), and
 * hovering units shows no names meanwhile. For a user who is not new (`isNoob`) the highlight ends after
 * 5 s (`setAvatarHightlightTimer` -> `removeAvatarHighlightTimer`, `unregisterHintWindow("avatar")`);
 * otherwise it lasts as long as the bubble does (`removeView`).
 */
export const RoomObjectMenuWidget = () => {
    const [ selectedData, setSelectedData ] = useState<ISimpleRoomObjectData | undefined>(undefined);
    const [ hoverData, setHoverData ] = useState<ISimpleRoomObjectData | undefined>(undefined);
    const room = useRoom();
    const nameChangeAllowed = useUserStore(x => x.nameChangeAllowed);
    // `RWAIE_AVATAR_INFO`: the own user's name over their avatar from the moment they are in the room.
    const [ dismissedEntryKey, setDismissedEntryKey ] = useState<string | undefined>(undefined);
    const ownRoomObjectId = useOwnRoomObjectId();
    const contextMenu = useRoomFurnitureContextMenu();
    const isDecorating = useRoomStore(x => x.isDecorating);
    const isPlayingGame = useRoomIsPlayingGame();
    // `RoomUI` creates `RWE_AVATAR_INFO` - every unit's menu and name, and the decorate bubble - only for a session that is not spectating.
    const isSpectating = useRoomIsSpectating();
    const forcedBotMenuId = useRoomStore(x => x.forcedBotMenuId);
    // The room object's type is a pet's breed name, not its kind; the user list knows the kind.
    const selectedUserType = useRoomStore(x => (selectedData ? x.usersByRoomObjectId[selectedData.objectId]?.userType : undefined));
    const { setForcedBotMenuId } = useRoomBotsActions();
    const forcedBotObjectId = useRoomObjectIdByWebId(forcedBotMenuId ?? -1, RoomObjectUserType.RentableBot);
    const hasClickUserWired = useWiredStore(x => x.hasClickUserWired);
    const userClickHandled = useWiredStore(x => x.userClickHandled);
    // `§_-M2g§`: the room index whose menu waits for the server's answer, or the options that came of it.
    const [ wiredMenu, setWiredMenu ] = useState<WiredUserMenuState>(NO_WIRED_USER_MENU);
    const furniContextMenu = useWiredStore(x => x.furniContextMenu);
    const { setFurniContextMenu } = useWiredEnvironmentActions();
    const [ seenClickAnswer, setSeenClickAnswer ] = useState(userClickHandled);
    const isNoob = useUserStore(x => Number(x.noobnessLevel) !== Number(NoobnessLevelEnum.NotNoob));
    // The room entry whose highlight timer has run out.
    const [ highlightEndedKey, setHighlightEndedKey ] = useState<string | undefined>(undefined);
    const { showHint } = useHintActions();
    const ownAvatarInfoRequests = useRoomStore(x => x.ownAvatarInfoRequests);
    const [ seenOwnAvatarInfoRequests, setSeenOwnAvatarInfoRequests ] = useState(ownAvatarInfoRequests);

    // `onUserClickHandledEvent`: the answer for the selected unit opens its menu, the wired one or none.
    if (userClickHandled !== seenClickAnswer) {
        setSeenClickAnswer(userClickHandled);

        if (userClickHandled) setWiredMenu(answerWiredUserMenu(wiredMenu, userClickHandled, (Number(selectedData?.category) === Number(RoomObjectCategoryEnum.Unit)) ? selectedData?.objectId : undefined));
    }

    // `RWRBFOCME_OPEN`: the server asked for a bot's menu, so it opens as if the bot were clicked.
    // The request is cleared from the room store in an effect: clearing it while rendering updates every other component reading the store.
    const [ takenForcedBotMenuId, setTakenForcedBotMenuId ] = useState<number | undefined>(undefined);

    if ((forcedBotMenuId !== undefined) && (forcedBotObjectId !== undefined) && (forcedBotMenuId !== takenForcedBotMenuId)) {
        setTakenForcedBotMenuId(forcedBotMenuId);
        setSelectedData({ objectId: forcedBotObjectId, category: RoomObjectCategoryEnum.Unit });
    }

    if ((forcedBotMenuId === undefined) && (takenForcedBotMenuId !== undefined)) setTakenForcedBotMenuId(undefined);

    useEffect(() => {
        if ((forcedBotMenuId !== undefined) && (forcedBotMenuId === takenForcedBotMenuId)) setForcedBotMenuId(undefined);
    }, [ forcedBotMenuId, takenForcedBotMenuId, setForcedBotMenuId ]);

    /** Nothing is selected any more; the wired menus go with it. */
    const onClose = () => {
        setSelectedData(undefined);
        setWiredMenu(NO_WIRED_USER_MENU);
        setFurniContextMenu(undefined);
    };

    // `dispatchOwnAvatarInfo` -> `updateUserView(own, allowNameChange false)`: `AvatarContextInfoButtonView` over the own avatar, once per room entry until something else is selected. A user who may change the name gets the minimised menu selected instead.
    const entryKey = (room && !isSpectating && !nameChangeAllowed && (ownRoomObjectId >= 0)) ? `${room.roomId}:${ownRoomObjectId}` : undefined;
    const entryData: ISimpleRoomObjectData | undefined = (entryKey && (entryKey !== dismissedEntryKey)) ? { objectId: ownRoomObjectId, category: RoomObjectCategoryEnum.Unit } : undefined;

    // The own avatar info asked for again (the toolbar's me icon): the name bubble comes back, unhighlighted, unless it or the own menu is already up (`updateUserView`).
    if (ownAvatarInfoRequests !== seenOwnAvatarInfoRequests) {
        setSeenOwnAvatarInfoRequests(ownAvatarInfoRequests);

        if ((selectedData?.objectId !== ownRoomObjectId) && (!entryData || selectedData)) {
            setSelectedData(undefined);
            setWiredMenu(NO_WIRED_USER_MENU);
            setHighlightEndedKey(entryKey);
            setDismissedEntryKey(undefined);
        }
    }

    // `§_-N2P§`: the entry's own name bubble is up and its highlight not over.
    const highlighting = !!entryData && !selectedData && (entryKey !== highlightEndedKey);
    const avatarHintTarget = useHintTarget('avatar', highlighting && !isDecorating);

    useEffect(() => {
        if (highlighting && !isDecorating) showHint('avatar');
    }, [ highlighting, isDecorating, showHint ]);

    // `setAvatarHightlightTimer`: 5 s, for a user who is not new.
    useEffect(() => {
        if (!highlighting || isNoob) return;

        const timeout = setTimeout(() => setHighlightEndedKey(entryKey), AVATAR_HIGHLIGHT_MS);

        return () => clearTimeout(timeout);
    }, [ highlighting, isNoob, entryKey ]);

    useRoomEventDispatcher(RoomWidgetUpdateRoomObjectEvent.OBJECT_DESELECTED, onClose);

    useRoomEventDispatcher<RoomWidgetUpdateRoomObjectEvent>([ RoomWidgetUpdateRoomObjectEvent.USER_REMOVED, RoomWidgetUpdateRoomObjectEvent.FURNI_REMOVED ], (event) => {
        if (selectedData && (selectedData.objectId === event.objectId) && (selectedData.category === event.category)) onClose();
    });

    useRoomEventDispatcher<RoomWidgetUpdateRoomObjectEvent>(RoomWidgetUpdateRoomObjectEvent.OBJECT_SELECTED, (event) => {
        setSelectedData({ objectId: event.objectId, category: event.category });
        setHoverData(undefined);
        setDismissedEntryKey(entryKey);
        setWiredMenu(holdWiredUserMenu(wiredMenu, (hasClickUserWired && (Number(event.category) === Number(RoomObjectCategoryEnum.Unit))) ? event.objectId : undefined));
        setFurniContextMenu(undefined);
    });

    useRoomEventDispatcher<RoomWidgetUpdateRoomObjectEvent>(RoomWidgetUpdateRoomObjectEvent.OBJECT_ROLL_OVER, (event) => {
        if (highlighting || selectedData || (event.category !== RoomObjectCategoryEnum.Unit)) return;

        setHoverData({ objectId: event.objectId, category: event.category });
    });

    useRoomEventDispatcher<RoomWidgetUpdateRoomObjectEvent>(RoomWidgetUpdateRoomObjectEvent.OBJECT_ROLL_OUT, (event) => {
        if (highlighting || !hoverData || (event.category !== RoomObjectCategoryEnum.Unit) || (hoverData.objectId !== event.objectId)) return;

        setHoverData(undefined);
    });

    // Someone leaving takes their name with them, as their menu above.
    useRoomEventDispatcher<RoomWidgetUpdateRoomObjectEvent>(RoomWidgetUpdateRoomObjectEvent.USER_REMOVED, (event) => {
        if (hoverData?.objectId === event.objectId) setHoverData(undefined);
    });

    if (!room) return null;

    // `updateUserView`: setting up another user's `AvatarMenuView` takes their friend name tag down, held back by wired or not.
    const avatarMenuObjectId = (selectedData && (selectedData.category === RoomObjectCategoryEnum.Unit) && (selectedUserType === RoomObjectUserType.User) && (selectedData.objectId !== ownRoomObjectId) && !isPlayingGame) ? selectedData.objectId : undefined;

    const renderSelected = () => {
        if (!selectedData || (selectedData.objectId < 0)) return null;

        switch (selectedData.category) {
            case RoomObjectCategoryEnum.Floor:
            case RoomObjectCategoryEnum.Wall: {
                if (furniContextMenu?.furniId === wiredFurniMenuId(selectedData.objectId, selectedData.category === RoomObjectCategoryEnum.Wall)) {
                    return (
                        <RoomObjectMenuBubble objectData={selectedData}>
                            <RoomObjectMenuWiredFurni
                                objectData={selectedData}
                                contextMenu={furniContextMenu}
                                onClose={onClose}
                            />
                        </RoomObjectMenuBubble>
                    );
                }

                // Selecting furniture asks its logic for a context menu; only some kinds offer one.
                if (!contextMenu || (contextMenu.objectId !== selectedData.objectId) || (contextMenu.category !== selectedData.category)) return null;

                return (
                    <RoomObjectMenuBubble objectData={selectedData}>
                        <FurnitureContextMenuView
                            objectData={selectedData}
                            menu={contextMenu.menu}
                            onClose={onClose}
                        />
                    </RoomObjectMenuBubble>
                );
            }
            case RoomObjectCategoryEnum.Unit: {
                const userType = selectedUserType;

                if ((userType === undefined) || isSpectating) return null;

                // `isGameMode()` - `updateUserView` / `updatePetView` / `updateRentableBotView` set no menu up.
                if (isPlayingGame && (userType !== RoomObjectUserType.Bot)) return null;

                const bubble = (children: ReactNode) => (
                    <RoomObjectMenuBubble
                        objectData={selectedData}
                        userType={userType}
                    >
                        {children}
                    </RoomObjectMenuBubble>
                );

                // Decorating, your own avatar wears the decorate bubble rather than a menu.
                if (isDecorating && (selectedData.objectId === ownRoomObjectId)) return null;

                if (wiredMenu.menu?.index === selectedData.objectId) {
                    return bubble(
                        <RoomObjectMenuWiredUser
                            menu={wiredMenu.menu}
                            onNormalMenu={() => setWiredMenu(NO_WIRED_USER_MENU)}
                            onClose={onClose}
                        />,
                    );
                }

                // `maybeSetupMenuView`.
                if (wiredMenu.heldIndex === selectedData.objectId) return null;

                switch (userType) {
                    case RoomObjectUserType.Pet:
                        return bubble(
                            <RoomObjectMenuPet
                                objectData={selectedData}
                                onClose={onClose}
                            />,
                        );
                    case RoomObjectUserType.RentableBot:
                        return bubble(
                            <InfoBubbleRentableBotView
                                objectData={selectedData}
                                onClose={onClose}
                            />,
                        );
                    case RoomObjectUserType.Bot:
                        // A bot has nothing to offer but its name.
                        return <RoomObjectMenuNameBubble objectData={selectedData} />;
                    case RoomObjectUserType.User:
                        if (selectedData.objectId === ownRoomObjectId) {
                            return bubble(
                                <InfoBubbleOwnAvatarView
                                    objectData={selectedData}
                                    onClose={onClose}
                                />,
                            );
                        }

                        return bubble(
                            <InfoBubbleAvatarView
                                objectData={selectedData}
                                onClose={onClose}
                            />,
                        );
                }

                return null;
            }
        }

        return null;
    };

    const renderUnitBubble = () => {
        if (hoverData && !isDecorating) {
            if (isSpectating) return null;

            return (
                <RoomObjectMenuNameBubble
                    key="hover"
                    objectData={hoverData}
                />
            );
        }

        const selected = renderSelected();

        if (selected) return selected;

        if (!entryData || selectedData || isDecorating) return null;

        // The entry name fades like any other; once gone it stays gone for this entry.
        return (
            <RoomObjectMenuNameBubble
                key="entry"
                objectData={entryData}
                onClose={() => setDismissedEntryKey(entryKey)}
                targetRef={avatarHintTarget}
            />
        );
    };

    return (
        <>
            {isDecorating && !isSpectating && (ownRoomObjectId >= 0) && (
                <RoomObjectMenuBubble
                    objectData={{ objectId: ownRoomObjectId, category: RoomObjectCategoryEnum.Unit }}
                    userType={RoomObjectUserType.User}
                >
                    <DecorateModeBubbleView />
                </RoomObjectMenuBubble>
            )}
            {renderUnitBubble()}
            {!isSpectating && <RoomObjectMenuFriendNames menuObjectId={avatarMenuObjectId} />}
        </>
    );
};
