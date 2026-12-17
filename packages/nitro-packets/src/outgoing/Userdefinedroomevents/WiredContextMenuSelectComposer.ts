// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownClass_ebdbf0`: the user chose an option a wired put in a furni's or a user's menu.
 * The header is the port's own (7785).
 */
export type WiredContextMenuSelectComposerType = {
    isUser: boolean;
    objectId: number;
    optionId: number;
};

export class WiredContextMenuSelectComposer implements IOutgoingPacket<WiredContextMenuSelectComposerType> {
    public constructor(private params: WiredContextMenuSelectComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.isUser,
            this.params.objectId,
            this.params.optionId,
        ];
    }
}
