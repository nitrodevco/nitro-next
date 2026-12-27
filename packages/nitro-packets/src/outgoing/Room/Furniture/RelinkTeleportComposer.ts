// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The teleport relink dialog linking the teleport whose infostand button was pressed to the one
 * chosen in its menu. The header is the port's own (7710), which only a server that has it answers.
 */
export type RelinkTeleportComposerType = {
    sourceItemId: number;
    targetItemId: number;
};

export class RelinkTeleportComposer implements IOutgoingPacket<RelinkTeleportComposerType> {
    public constructor(private params: RelinkTeleportComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.sourceItemId,
            this.params.targetItemId,
        ];
    }
}
