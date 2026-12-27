// Body filled by hand: the packet sync must not replace it.
import { UpdateWiredComposer, UpdateWiredComposerType } from './UpdateWiredComposer';

export type UpdateSelectorComposerType = UpdateWiredComposerType & {
    /** Narrow the incoming selection instead of replacing it. */
    isFilter: boolean;
    /** Select everything the selector does not match. */
    isInvert: boolean;
};

/** The two flags go out as bare booleans after `stuffIds`. */
export class UpdateSelectorComposer extends UpdateWiredComposer<UpdateSelectorComposerType> {
    protected override definitionSpecifics(): (number | boolean)[] {
        return [
            this.params.isFilter,
            this.params.isInvert,
        ];
    }
}
