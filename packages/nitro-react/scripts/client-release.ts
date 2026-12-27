/**
 * Not Flash's: what makes one build of the client serve any hotel (`docs/packets.md`, Turbo's
 * `docs/client-releases.md`). A hotel's packet ids and public key are not compiled in: they are a
 * file of their own, which the page loads before the client. A server publishing the build writes
 * its own in that file's place and changes the one name in `index.html`, so new ids need no new
 * build. `vite.config.ts` writes the file and the record; `send-client.ts` sends a build to a hotel.
 */
import { createHash } from 'node:crypto';

/** The build's record of itself, beside `index.html`. */
export const CLIENT_RECORD_FILE = 'client.json';

/** Goes up when a server must stamp a build in another way. */
export const CLIENT_RECORD_FORMAT = 1;

/** As much of a packet manifest as this reads; the hotel's file holds all of it, the public key too. */
type Manifest = { revision: string; incoming: Record<string, number>; outgoing: Record<string, number> };

/** What a server needs to know of a build to publish it as its own. */
export type ClientRecord = {
    format: number;
    /** The build's name, as `index.html`'s `nitro-build` has it. */
    build: string;
    /** The hotel's file in this build. `index.html` names it once, and nothing else does. */
    hotel: string;
    /** Every packet the client has, by name: a hotel that lacks one cannot serve this build. */
    incoming: string[];
    outgoing: string[];
};

/**
 * The hotel's file: a plain script that sets `NitroPackets`. Named by its content, as a page may be
 * cached and the file for ever.
 */
export const hotelFile = (manifest: Manifest) => {
    const source = `globalThis.NitroPackets=${JSON.stringify(manifest)};\n`;

    return { fileName: `assets/hotel-${createHash('sha256').update(source).digest('hex').slice(0, 16)}.js`, source };
};

/** What the client's own `packet-manifest.json` becomes in a build: the ids the hotel's file set. */
export const HOTEL_PACKETS_MODULE = `
const packets = globalThis.NitroPackets;

if (!packets) throw new Error('The hotel\\'s packet ids did not load (assets/hotel-*.js).');

export default packets;
`;

export const clientRecord = (build: string, manifest: Manifest): ClientRecord => ({
    format: CLIENT_RECORD_FORMAT,
    build,
    hotel: hotelFile(manifest).fileName,
    incoming: Object.keys(manifest.incoming).sort(),
    outgoing: Object.keys(manifest.outgoing).sort(),
});
