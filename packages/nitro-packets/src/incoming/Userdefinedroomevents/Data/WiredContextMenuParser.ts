// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** Build 140's `UnknownClass_8b65d1`: an option a wired add-on puts in a furni's or a user's menu. */
export interface IWiredContextMenuOption {
    id: number;
    name: string;
    /** Whether its conditions hold; a disabled one is drawn and cannot be chosen. */
    enabled: boolean;
}

export const WiredContextMenuParser = (wrapper: IMessageDataWrapper): IWiredContextMenuOption[] => {
    const options: IWiredContextMenuOption[] = [];

    let count = wrapper.readInt();

    while (count > 0) {
        options.push({ id: wrapper.readInt(), name: wrapper.readString(), enabled: wrapper.readBoolean() });

        count--;
    }

    return options;
};
