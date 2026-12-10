/**
 * What the catalogue's song disk page asks the server - `SongDiskProductViewCatalogWidget`'s
 * `GetOfficialSongIdMessageComposer` (the answer lands in `CatalogMediaSlice`). The song info its
 * `getSongLength` falls back on is the sound manager's (`requestSongInfoWithoutSamples`).
 */
import { GetOfficialSongIdComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';

/** `onSelectProduct`: the song id behind a disk whose extra parameter is an official song's code. */
export const requestOfficialSongId = (send: Send, officialSongId: string) => send(new GetOfficialSongIdComposer({ officialSongId }));
