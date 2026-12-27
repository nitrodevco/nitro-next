/**
 * The connection's latency tests (`LatencyTracker`): a `LatencyPingRequest` every
 * `latencytest.interval` ms, the round trip kept as the latest latency, and every
 * `latencytest.report.index` answers a `LatencyPingReport` when the average moved. The arithmetic is
 * `LatencyTracker` in `#base/utils`.
 *
 * `showOwnPingChat` is the `:ping` command.
 */
import { RoomChatTypeEnum } from '@nitrodevco/nitro-api';
import { LatencyPingReportComposer, LatencyPingRequestComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { getRoom, roomStore } from '#base/context/room';
import { systemStore } from '#base/context/system';
import { getTimer, LatencyTracker } from '#base/utils';

import { GENERIC_CHAT_STYLE, insertRoomChat } from '../room/freeFlowChatCommands';

let tracker: LatencyTracker | undefined;

/** A timer waits for the next test to be due, where Flash asks every frame. Returns the stop. */
export const startLatencyTracking = (send: Send) => {
    const current = new LatencyTracker();
    let timer: ReturnType<typeof setTimeout> | undefined;

    tracker = current;
    current.init(systemStore.getState().config);

    const schedule = () => {
        const due = current.nextTestTime;

        if (due === undefined) return;

        timer = setTimeout(() => {
            const requestId = current.update(getTimer());

            if (requestId !== undefined) send(new LatencyPingRequestComposer({ requestId }));

            schedule();
        }, Math.max(0, due - getTimer()));
    };

    schedule();

    return () => {
        clearTimeout(timer);

        if (tracker === current) tracker = undefined;
    };
};

/**
 * Sends the report when the answer completes a set that warrants one, and hands the new latency to
 * the active canvas's fps counter.
 */
export const onLatencyPingResponse = (send: Send, requestId: number) => {
    const report = tracker?.onPingResponse(requestId, getTimer());
    const canvas = getRoom()?.canvas;

    if (canvas) canvas.pingMs = getLatencyPingMs();

    if (report) send(new LatencyPingReportComposer(report));
};

/** The last round trip in ms, -1 while none has been measured. */
export const getLatencyPingMs = () => tracker?.latestLatency ?? -1;

/**
 * A client-side chat of type 11 over the user's own avatar in the generic style, carrying the latest
 * latency (-1 before the first answer). Only in a room.
 */
export const showOwnPingChat = () => {
    if (!getRoom()) return;

    insertRoomChat(roomStore.getState().ownRoomIndex, '', RoomChatTypeEnum.Ping, GENERIC_CHAT_STYLE, [], getLatencyPingMs());
};
