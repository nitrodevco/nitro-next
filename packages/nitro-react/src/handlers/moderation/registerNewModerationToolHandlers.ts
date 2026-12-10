/**
 * `NewModerationTool`'s message events: a hotel alert, or a notification whisper in its one room,
 * may open the tool (`newModerationToolCommands`). It also listens for `IsBadgeRequestFulfilled`,
 * and does nothing with it.
 */
import { HabboBroadcastMessage, WhisperMessage } from '@nitrodevco/nitro-packets';

import { maybeOpenNewModerationTool, maybeOpenNewModerationToolFromWhisper } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerNewModerationToolHandlers = ({ subscribe }: WebSocketConnection) => subscribeAll(subscribe, [
    on(HabboBroadcastMessage, data => maybeOpenNewModerationTool(data.messageText)),
    on(WhisperMessage, data => maybeOpenNewModerationToolFromWhisper(data.text, data.styleId)),
]);
