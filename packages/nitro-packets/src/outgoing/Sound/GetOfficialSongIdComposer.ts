// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The song id behind an official song's code. */
export type GetOfficialSongIdComposerType = {
    officialSongId: string;
};

export class GetOfficialSongIdComposer implements IOutgoingPacket<GetOfficialSongIdComposerType> {
    public constructor(private params: GetOfficialSongIdComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.officialSongId,
        ];
    }
}
