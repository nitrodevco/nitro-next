import { AvatarEffectSelectedComposer, CantConnectMessage, CloseConnectionMessage, FlatAccessDeniedMessage, OpenConnectionMessage, RoomReadyMessage } from '@nitrodevco/nitro-packets';
import { GetRoomEngine } from '@nitrodevco/nitro-renderer';

import { adoptSecondaryRoom, keepRoomBeingLeft, leaveRoomAsNewUser, onRoomSessionForNoobLobbyOffer } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { navigatorStore } from '#base/context/navigator';
import { RoomSessionSliceInitialState, RoomState, roomStore } from '#base/context/room';
import { systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * The room session's lifecycle (`RoomSessionManager`): the connection opening starts it, `RoomReady`
 * names the room to build, and closing, an access denial or a failed connect ends it and puts the
 * hotel view back.
 */
export const registerRoomDirectoryHandlers = ({ subscribe, send }: WebSocketConnection) => {
    // The current room id, kept to dispose it on the next enter.
    let currentRoomId = 0;

    /*
     * The session ended, so no effect is worn: the effects window shows none, and the server is told
     * to take the worn one off. The last chosen effect is kept, so it can be put back on in the next
     * room (`effects.reactivate.on.room.entry`).
     */
    const deselectAllEffects = () => {
        userStore.getState().selectAvatarEffect(0);

        send(new AvatarEffectSelectedComposer({ effectType: -1 }));
    };

    /*
     * The room exists from the moment a session starts, as in Flash: it is the black "entering"
     * screen while the doorbell rings, the password is checked or the room packets are on their way.
     * The server-side entries (a teleport or forced move, where the client started no session) come
     * through here too, and do nothing for a room already current.
     *
     * `force`: a new session always replaces the current one, even for the same room id.
     *
     * Not Flash's: a room a client module keeps is drawn on rather than disposed, and a room a
     * module already draws is taken as it is (`commands/room/secondaryRooms.ts`).
     */
    const enterRoom = (roomId: number, force: boolean = false) => {
        if (!force && currentRoomId === roomId) return;

        // The queue window is the session's: a new session starts without one, and the server sends
        // its own line's status if it has one.
        navigatorStore.getState().setRoomQueue(undefined);

        let keepPrevious = false;

        if (currentRoomId !== 0) {
            deselectAllEffects();

            keepPrevious = keepRoomBeingLeft(roomStore.getState().room, roomId);

            if (!keepPrevious) {
                GetRoomEngine().disposeRoom(currentRoomId);
                // The ended session's content may go once nothing uses it.
                GetRoomEngine().purgeRoomContent();
            }
        }

        const adopted = (currentRoomId !== roomId) ? adoptSecondaryRoom(roomId) : undefined;

        currentRoomId = roomId;

        systemStore.getState().setLandingViewVisible(false);
        roomStore.getState().setRoom(adopted?.room ?? GetRoomEngine().createRoom(roomId), { state: adopted?.state, keepPrevious });

        onRoomSessionForNoobLobbyOffer(send, roomId);
    };

    /**
     * `RoomReady` for the room already built is the server sending it again: the room is built anew
     * in the same session, so nothing a session's end does happens. The session forgets its users
     * and the own user's index, and keeps the rest (rights, ownership, the trade mode).
     */
    const onRoomReady = (roomId: number) => {
        const state = roomStore.getState();

        if ((currentRoomId !== roomId) || !state.room?.isInitialized) {
            enterRoom(roomId);

            return;
        }

        const session = Object.fromEntries(Object.keys(RoomSessionSliceInitialState)
            .filter(key => key !== 'ownRoomIndex')
            .map(key => [ key, state[key as keyof typeof RoomSessionSliceInitialState] ])) as RoomState;

        GetRoomEngine().disposeRoom(roomId);
        roomStore.getState().setRoom(GetRoomEngine().createRoom(roomId), { state: session });
    };

    const leaveRoom = () => {
        // The queue window goes with the session's room desktop.
        navigatorStore.getState().setRoomQueue(undefined);

        if (currentRoomId !== 0) {
            deselectAllEffects();
            // A room a module keeps is kept beside another room, not over the hotel view.
            keepRoomBeingLeft(roomStore.getState().room, undefined);

            GetRoomEngine().disposeRoom(currentRoomId);
            GetRoomEngine().purgeRoomContent();

            currentRoomId = 0;
        }

        roomStore.getState().setRoom(undefined);
        systemStore.getState().setLandingViewVisible(true);

        onRoomSessionForNoobLobbyOffer(send, undefined);
        // A new user goes on to a lobby, or home out of one; the hotel view shows until it opens.
        leaveRoomAsNewUser(send);
    };

    // Client-side session start/end requests (goToRoom, the toolbar's hotel view button).
    const unsubscribeSessionRequests = systemStore.subscribe((state, previous) => {
        const request = state.roomSessionRequest;

        if (!request || (request === previous.roomSessionRequest)) return;

        if (request.type === 'start') enterRoom(request.roomId, true);
        else leaveRoom();
    });

    const unsubscribePackets = subscribeAll(subscribe, [
        on(OpenConnectionMessage, data => enterRoom(data.roomId)),

        on(RoomReadyMessage, data => onRoomReady(data.roomId)),

        on(CloseConnectionMessage, () => leaveRoom()),

        /*
         * No username means our own doorbell ring was refused or unanswered, so the pending session
         * is disposed. A username is a verdict on someone else ringing at a room we control.
         */
        on(FlatAccessDeniedMessage, (data) => {
            if (data.username.length) return;

            leaveRoom();
        }),

        // The navigator quits the pending session; this puts the hotel view back.
        on(CantConnectMessage, () => leaveRoom()),
    ]);

    return () => {
        unsubscribeSessionRequests();
        unsubscribePackets();
    };
};
