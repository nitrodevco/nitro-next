// Body filled by hand from build 116's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownClass_f98328`: the teleport relink dialog linking the teleport its infostand
 * button was pressed on to the one chosen in its menu (`UnknownClass_0f9d2a.submit`). The header is
 * the port's own (7710), which only a server that has it answers.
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
