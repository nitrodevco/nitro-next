/**
 * Not Flash's: getting a hotel's packet manifest for a build (Turbo's `docs/packet-ids.md`). A
 * hotel that rotated its packet ids serves the manifest a client must be built with, to a build
 * that knows its token; the build tells the hotel when it is done, and the hotel then starts
 * speaking those ids. `nitro-react/vite.config.ts` runs these for a build whose `.env` names the
 * hotel; `activate-packet-manifest.ts` (`yarn packets:activate`) reports a build some time later.
 *
 * Everything here runs in Node at build time. The token is read from the environment by the caller
 * and is never part of what the build writes.
 */

/** A packet manifest: the revision the hello names, and each packet's id by its name, from the client's side. */
export type PacketManifestFile = {
    revision: string;
    incoming: Record<string, number>;
    outgoing: Record<string, number>;
    /** The hotel's RSA public key, both numbers in hex; left out by a hotel that does not encrypt. */
    encryption?: { modulus: string; exponent: string };
};

/** Where a hotel serves the manifest, hears of a finished build and takes in a release, and the token for all three. */
export type PacketManifestSource = {
    /** The hotel's `GET /api/admin/client-build/manifest`, whole. */
    url: string;
    token: string;
};

/** Where a build keeps the revision it was made with, from the repository's root, for `yarn packets:activate`. */
export const BUILT_REVISION_FILE = 'packages/nitro-react/node_modules/.cache/packet-revision.json';

/** The two packets whose ids never change: the hello a server reads before it knows the build, and the reason it gives for closing. */
const PINNED = [ [ 'outgoing', 'ClientHelloComposer' ], [ 'incoming', 'DisconnectReasonMessage' ] ] as const;

/** A header is written as a short. */
const MAX_HEADER = 32767;

/** How many names an error lists before it only counts the rest. */
const MAX_LISTED = 12;

const listed = (names: string[]) => ((names.length > MAX_LISTED) ? `${names.slice(0, MAX_LISTED).join(', ')} and ${names.length - MAX_LISTED} more` : names.join(', '));

/** Where the hotel hears that a build is finished: `finished` beside the manifest's own address. */
export const finishedUrl = (manifestUrl: string) => new URL('finished', manifestUrl).toString();

/**
 * Checks a manifest a hotel served against the one the client is written for (`packet-manifest.json`)
 * and hands it back typed. It must give every packet the client names an id, no id twice on a side,
 * and leave the two pinned packets where they are; a packet only the hotel names is one this client
 * does not know yet, and is kept out of the result. Throws with what is wrong.
 */
export const checkPacketManifest = (served: unknown, base: PacketManifestFile): PacketManifestFile => {
    const manifest = served as Partial<PacketManifestFile> | null;

    if (!manifest || (typeof manifest !== 'object') || (typeof manifest.revision !== 'string') || !manifest.revision.length) throw new Error('The packet manifest has no revision.');

    const result: PacketManifestFile = { revision: manifest.revision, incoming: {}, outgoing: {} };

    for (const side of [ 'incoming', 'outgoing' ] as const) {
        const ids = manifest[side];

        if (!ids || (typeof ids !== 'object')) throw new Error(`The packet manifest has no ${side} packets.`);

        const missing = Object.keys(base[side]).filter(name => !Object.hasOwn(ids, name));

        if (missing.length) throw new Error(`The hotel's packet manifest has no id for ${missing.length} ${side} packet(s) this client has: ${listed(missing)}. Its server and this client are of different versions: update whichever is behind.`);

        const taken = new Map<number, string>();

        for (const name of Object.keys(base[side])) {
            const id = ids[name];

            if (!Number.isInteger(id) || (id < 0) || (id > MAX_HEADER)) throw new Error(`The packet manifest gives ${name} the id ${String(id)}, which is not a header (0 to ${MAX_HEADER}).`);

            const other = taken.get(id);

            if (other !== undefined) throw new Error(`The packet manifest gives ${other} and ${name} the same ${side} id, ${id}.`);

            taken.set(id, name);
            result[side][name] = id;
        }
    }

    for (const [ side, name ] of PINNED) {
        if (result[side][name] !== base[side][name]) throw new Error(`The packet manifest moves ${name} from ${base[side][name]} to ${result[side][name]}: that packet's id never changes, or no server could tell this build what it is.`);
    }

    const encryption = checkEncryption(manifest.encryption);

    return encryption ? { ...result, encryption } : result;
};

/** The public key a hotel served with its manifest, if it encrypts. A malformed one is refused: its client could not log in. */
const checkEncryption = (served: unknown): PacketManifestFile['encryption'] => {
    if ((served === undefined) || (served === null)) return undefined;

    const { modulus, exponent } = served as Record<string, unknown>;
    const isHex = (value: unknown): value is string => (typeof value === 'string') && /^[0-9a-f]+$/i.test(value);

    if (!isHex(modulus) || !isHex(exponent)) throw new Error('The packet manifest\'s encryption key is not a modulus and an exponent in hex.');

    return { modulus, exponent };
};

const request = async (url: string, token: string, init: RequestInit, what: string) => {
    let response: Response;

    try {
        response = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });
    } catch (error) {
        throw new Error(`Could not ${what}: the hotel did not answer (${(error as Error).message}).`, { cause: error });
    }

    if (response.ok) return response;

    const said = (await response.text().catch(() => '')).slice(0, 300);

    throw new Error(`Could not ${what}: the hotel answered ${response.status}${(response.status === 401) ? ' (is TURBO_BUILD_TOKEN the hotel\'s build token?)' : ''}${said ? `: ${said}` : ''}`);
};

/** Reads the manifest the hotel wants a client built with, checked against `base`. Throws when it cannot be had: a build must not go on with other ids. */
export const fetchPacketManifest = async (source: PacketManifestSource, base: PacketManifestFile): Promise<PacketManifestFile> => {
    const response = await request(source.url, source.token, { method: 'GET' }, 'read the hotel\'s packet manifest');
    let served: unknown;

    try {
        served = await response.json();
    } catch {
        throw new Error('Could not read the hotel\'s packet manifest: its answer is not JSON. Is TURBO_MANIFEST_URL the whole address of /api/admin/client-build/manifest?');
    }

    return checkPacketManifest(served, base);
};

/**
 * Tells the hotel a client built with `revision` is published: it warns everyone online and then
 * starts speaking that revision's ids. Throws when the hotel refuses - the ids were rotated again
 * since this build read them, so this build is not the one to bring into use.
 */
export const reportBuildFinished = async (source: PacketManifestSource, revision: string) => {
    await request(finishedUrl(source.url), source.token, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ revision }) }, `tell the hotel the build of ${revision} is finished`);
};

/** Where the hotel takes in a build as a release: `release` beside the manifest's own address. */
export const releaseUrl = (manifestUrl: string) => new URL('release', manifestUrl).toString();

/** Sends the hotel a build of the client, zipped, to publish as its own (`yarn client:send`). Answers with what the hotel says it did with it. */
export const sendRelease = async (source: PacketManifestSource, zip: Uint8Array<ArrayBuffer>): Promise<string> => {
    const response = await request(releaseUrl(source.url), source.token, { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: zip }, 'send the client to the hotel');
    const { message } = await response.json() as { message: string };

    return message;
};

/** The hotel a build is for, from its environment: undefined when it names none, and an error when it names one without a token. */
export const packetManifestSource = (env: Record<string, string | undefined>): PacketManifestSource | undefined => {
    const url = env.TURBO_MANIFEST_URL?.trim();

    if (!url) return undefined;

    const token = env.TURBO_BUILD_TOKEN?.trim();

    if (!token) throw new Error('TURBO_MANIFEST_URL is set without TURBO_BUILD_TOKEN: the hotel serves its packet manifest only to a build that has its build token.');

    return { url, token };
};

/** Whether the build itself tells the hotel it is finished (`TURBO_BUILD_REPORT`, on unless `off`). */
export const reportsWhenBuilt = (env: Record<string, string | undefined>) => env.TURBO_BUILD_REPORT?.trim().toLowerCase() !== 'off';
