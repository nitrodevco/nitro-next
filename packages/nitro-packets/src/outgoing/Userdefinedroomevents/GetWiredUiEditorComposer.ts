// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownClass_fc5330`: asks for a wired UI furni's contents to edit, after `WiredUiEditorOpenMessage`.
 * The header is the port's own (7771).
 */
export type GetWiredUiEditorComposerType = {
    furniId: number;
};

export class GetWiredUiEditorComposer implements IOutgoingPacket<GetWiredUiEditorComposerType> {
    public constructor(private params: GetWiredUiEditorComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.furniId,
        ];
    }
}
