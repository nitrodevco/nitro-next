/**
 * The features a client names in its hello, from Habbo's build 116 on
 * (`ClientHelloMessageComposer`'s trailing list): the server sends a packet in its newer layout only
 * to a client that said it reads it. A server of an older revision never looks at the list and
 * keeps the older layouts, so the port announces - and reads by - only what the hotel's
 * configuration says its server honours (`client.capabilities`), and of those only what it has
 * ported.
 */
export const ClientCapability = {
    AvatarCollectibles: 'avatar_collectibles',
    PaidNameChange: 'paid_name_change',
    PetInventoryLocations: 'pet_inventory_locations',
    PrivateMarketplaceOffers: 'private_marketplace_offers',
    RoomDimmerLights: 'room_dimmer_lights',
    TraxPlaylistMachineId: 'trax_playlist_machine_id',
} as const;

export type ClientCapabilityName = typeof ClientCapability[keyof typeof ClientCapability];

/**
 * The features whose packet layouts the port reads and writes. Add a name with its parsers, never
 * before. `paid_name_change` changes no layout: it tells the server the client has the window to
 * push the offer and the reserved names to. Nor does `private_marketplace_offers` change one the
 * port reads by it: it tells the server the client parses offer type 5 in the offer lists (read by
 * the type's value) and has the private marketplace pages, whose packets only it asks for.
 * `trax_playlist_machine_id` (build 137) puts the sound machine's id at the end of its playlist,
 * which `PlayListMessage` reads by its being there.
 */
const PORTED: ReadonlySet<string> = new Set<string>([
    ClientCapability.AvatarCollectibles,
    ClientCapability.PaidNameChange,
    ClientCapability.PetInventoryLocations,
    ClientCapability.PrivateMarketplaceOffers,
    ClientCapability.RoomDimmerLights,
    ClientCapability.TraxPlaylistMachineId,
]);

let announced: ReadonlySet<string> = new Set<string>();

/**
 * Keeps the features this session announces: the configured ones the port has, in the order given.
 * Call it before the hello goes out; the parsers read by it from then on.
 */
export const setClientCapabilities = (names: readonly string[]): string[] => {
    const kept = names.filter((name, index) => PORTED.has(name) && (names.indexOf(name) === index));

    announced = new Set(kept);

    return kept;
};

/** Whether the hello announced `name`, so the server sends that feature's packets in the newer layout. */
export const hasClientCapability = (name: ClientCapabilityName): boolean => announced.has(name);
