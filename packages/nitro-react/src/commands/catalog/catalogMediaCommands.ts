/** What the catalogue's song disk page asks the server (`SongDiskProductViewCatalogWidget`). */
import { GetOfficialSongIdComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';

/** The song id behind a disk whose extra parameter is an official song's code. */
export const requestOfficialSongId = (send: Send, officialSongId: string) => send(new GetOfficialSongIdComposer({ officialSongId }));
