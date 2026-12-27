// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type NavigatorSetSearchCodeViewModeComposerType = {
    categoryName: string;
    viewMode: number;
};

export class NavigatorSetSearchCodeViewModeComposer implements IOutgoingPacket<NavigatorSetSearchCodeViewModeComposerType> {
    public constructor(private params: NavigatorSetSearchCodeViewModeComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.categoryName,
            this.params.viewMode,
        ];
    }
}
