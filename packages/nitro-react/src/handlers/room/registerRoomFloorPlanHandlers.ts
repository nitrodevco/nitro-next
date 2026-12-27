/**
 * What the floor plan editor listens to. Four of these packets also build the room in
 * `registerRoomMappingHandlers`; the editor keeps its own listeners to hold them as editable data.
 * Only the editor asks which tiles are in use (`RoomOccupiedTilesMessage`).
 *
 * The map, entry tile and thickness go in the room store and go with the room. The Builders Club
 * subscription and its countdown go in the user store: the countdown runs from the first status for
 * the rest of the session, editor open or not, so a membership that runs out while the editor is
 * closed finds its save disabled when it opens.
 */
import { RoomThicknessType } from '@nitrodevco/nitro-api';
import { BuildersClubSubscriptionStatusMessage, FloorHeightMapMessage, RoomEntryTileMessage, RoomOccupiedTilesMessage, RoomVisualizationSettingsMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { onRoomLeft, roomStore } from '#base/context/room';
import { systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';

import { on, subscribeAll } from '../packetSubscriptions';

/** In milliseconds. Each tick takes ten seconds off the countdown. */
const BC_COUNTDOWN_MS = 10000;
const BC_COUNTDOWN_SECONDS = 10;

/**
 * The multiplier the room draws with, as the thickness setting. Anything that is not one of the four
 * the client offers reads as normal.
 */
const thicknessFromMultiplier = (multiplier: number): RoomThicknessType => {
    switch (multiplier) {
        case 0.25: return RoomThicknessType.Thinnest;
        case 0.5: return RoomThicknessType.Thin;
        case 2: return RoomThicknessType.Thick;
        default: return RoomThicknessType.Normal;
    }
};

export const registerRoomFloorPlanHandlers = ({ subscribe }: WebSocketConnection) => {
    const { setFloorPlanReceivedModel, setFloorPlanFixedWallsHeight, setFloorPlanEntryPoint, setFloorPlanEntryPointDir, setFloorPlanOccupiedTiles, setFloorPlanThickness } = roomStore.getState();
    const { setBuildersClubSubscription, decreaseBuildersClubSecondsLeft } = userStore.getState();

    let bcCountdownTimer: ReturnType<typeof setInterval> | undefined;

    // The editor closes with the room it edits, also when a save reloads that room.
    const unsubscribeRoom = onRoomLeft(() => systemStore.getState().hideWindow('floor_plan_editor'));

    const unsubscribe = subscribeAll(subscribe, [
        on(FloorHeightMapMessage, (data) => {
            // The received map is also what a revert goes back to.
            setFloorPlanReceivedModel(data.modelData);
            setFloorPlanFixedWallsHeight(data.fixedWallsHeight);
        }),

        on(RoomEntryTileMessage, (data) => {
            setFloorPlanEntryPoint({ x: data.x, y: data.y });
            setFloorPlanEntryPointDir(data.rotation);
        }),

        on(RoomOccupiedTilesMessage, data => setFloorPlanOccupiedTiles(data.occupiedTiles)),

        on(RoomVisualizationSettingsMessage, data => setFloorPlanThickness(thicknessFromMultiplier(data.wallThickness), thicknessFromMultiplier(data.floorThickness))),

        on(BuildersClubSubscriptionStatusMessage, (data) => {
            setBuildersClubSubscription(data.secondsLeft, data.secondsLeftWithGrace, data.furniLimit, data.maxFurniLimit);

            // Flash keeps counting past zero; nothing reads below it, so the store is left alone
            // there.
            bcCountdownTimer ??= setInterval(() => {
                if (userStore.getState().buildersClubSecondsLeft > 0) decreaseBuildersClubSecondsLeft(BC_COUNTDOWN_SECONDS);
            }, BC_COUNTDOWN_MS);
        }),
    ]);

    return () => {
        unsubscribeRoom();
        unsubscribe();
        clearInterval(bcCountdownTimer);
    };
};
