import manifest from '../packet-manifest.json';

/** A hotel's RSA public key, both numbers in hex. */
export type ServerPublicKey = Readonly<{ modulus: string; exponent: string }>;

/**
 * Not Flash's: the ids this build's packets travel under, by name. `packet-manifest.json` holds
 * the stock ids and can be edited by hand; a build that names a hotel (`TURBO_MANIFEST_URL`) is
 * given that hotel's manifest in its place (`nitro-react/vite.config.ts`, `docs/packets.md`), so a
 * hotel that rotated its ids gets a client that speaks them. Nothing else gives a packet a number.
 */
export const PacketManifest: Readonly<{ revision: string; incoming: Readonly<typeof manifest.incoming>; outgoing: Readonly<typeof manifest.outgoing> }> = manifest;

/**
 * What the hello names this build with (`ClientHelloComposer`'s `production`): the manifest's
 * revision. A server that speaks other ids answers with disconnect reason 122.
 */
export const PACKET_REVISION: string = manifest.revision;

/**
 * The key the server signs the key exchange with, compiled in as Habbo's is. Only a hotel's own
 * manifest has one, while its encryption is on; a build without it does not encrypt.
 */
export const SERVER_PUBLIC_KEY: ServerPublicKey | undefined = (manifest as { encryption?: ServerPublicKey }).encryption;
