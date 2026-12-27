// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredGenerateWebApiKeyComposerType = {
    /** The variables web API addon that is open in the wired editor. */
    wiredId: number;
    /** True to generate the read key, false for the write key. */
    isReadKey: boolean;
};

/** Answered by `WiredWebApiKeyResultMessage`. */
export class WiredGenerateWebApiKeyComposer implements IOutgoingPacket<WiredGenerateWebApiKeyComposerType> {
    public constructor(private params: WiredGenerateWebApiKeyComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.wiredId,
            this.params.isReadKey,
        ];
    }
}
