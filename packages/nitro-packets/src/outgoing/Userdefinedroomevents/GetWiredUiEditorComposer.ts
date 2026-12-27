// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Asks for a wired UI furni's contents to edit, after `WiredUiEditorOpenMessage`. The header is the
 * port's own (7771).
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
