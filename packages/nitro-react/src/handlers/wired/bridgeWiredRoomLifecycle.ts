/**
 * Clears the wired state that belongs to a room when the room store's room changes. Not a packet
 * listener, hence not a `*Handlers`. The environment's own clearing is in
 * `registerWiredEnvironmentHandlers`, where its timer lives.
 *
 * A room that starts gets the wired menu's play test mode on its session, as `setRoom` has just
 * reset the session to its defaults.
 */
import { closeWiredSetup, invalidateWiredLink } from '#base/commands';
import { roomStore } from '#base/context/room';
import { wiredStore } from '#base/context/wired';

export const bridgeWiredRoomLifecycle = () => roomStore.subscribe((state, previous) => {
    if (state.room === previous.room) return;

    if (state.room) state.setPlayTestMode(wiredStore.getState().playTestMode);

    if (!previous.room) return;

    // The old room's furni went with it, so the highlights `close` takes off find nothing, which is
    // harmless.
    closeWiredSetup();
    // The Link's window and its dialogs go.
    invalidateWiredLink();

    wiredStore.getState().resetRoom();
});
