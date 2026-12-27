// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseStrings } from '@nitrodevco/nitro-api';

export type WiredEnvironmentMessageType = {
    /** The room has a "user clicks user" trigger, so a click on a user is sent as `WiredClickUserComposer` first. */
    hasClickUserWired: boolean;
    /** The achievements that can be earned in this room; empty when the server does not send the list. */
    enabledAchievements: string[];
    /**
     * The inputs of wired windows some trigger here waits for (`confirmation.primary`,
     * `cutscene.<id>.<choice>`); the client settles any other by itself.
     */
    wiredUiInputs: string[];
    /** Warn the user that windows in this room are the room owner's, not the hotel's. */
    showSafetyWarning: boolean;
};

/** The achievement list was added later, so it is only read when bytes are left. */
export class WiredEnvironmentMessage implements IIncomingPacket<WiredEnvironmentMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredEnvironmentMessageType {
        const hasClickUserWired = wrapper.readBoolean();
        const enabledAchievements = wrapper.bytesAvailable ? ParseStrings(wrapper) : [];
        const wiredUiInputs = wrapper.bytesAvailable ? ParseStrings(wrapper) : [];
        const showSafetyWarning = wrapper.bytesAvailable ? wrapper.readBoolean() : false;

        return { hasClickUserWired, enabledAchievements, wiredUiInputs, showSafetyWarning };
    }
}
