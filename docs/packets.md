# Packets (`nitro-packets`)

For the Turbo parsers/serializers, registration and end-to-end checks, see
[Nitro and Turbo development](turbo-development.md).

## Packet ids come from the manifest

A packet is its **name**. The id it travels under is in
`packages/nitro-packets/packet-manifest.json`, and nowhere else:

```json
{
    "revision": "WIN63-202609091217-117204808",
    "incoming": { "AuthenticationOKMessage": 731 },
    "outgoing": { "ClientHelloComposer": 4000 }
}
```

`IncomingHeader` and `OutgoingHeader` are that file's two maps (`src/PacketManifest.ts`), so
`IncomingHeader.AuthenticationOKMessage` is typed and reads the manifest. The hello sends the
manifest's `revision` as its production (`PACKET_REVISION`): `production.version` in the
configuration no longer reaches the server, and only names the Habbo release the client follows.

The committed file holds the stock ids, the same as Turbo's
`Turbo.Protocol/default-manifest.json`; `node tools/server-gaps.mjs <turbo checkout>` fails when
the two differ. It can be edited by hand for a server with other ids: change an id, and change the
`revision` to what that server expects in the hello. To add a packet, add its name and id on
both sides. One that only Habbo's newer clients have takes a free id from 7700-7799, the block the
two repositories share: Habbo's own ids for it change with every build.

### One build serves any hotel

A build does not compile the ids in. It writes them, with the hotel's public key when it has one, to
a file of their own that the page loads before the client: `assets/hotel-<hash>.js`, a plain script
that sets `NitroPackets` (`packages/nitro-react/scripts/client-release.ts`). A Turbo hotel that
publishes the client writes its own file in that one's place and changes the name in `index.html`,
so new ids need no new build. Beside `index.html`, `client.json` says what the server needs to know:

| Key | What it is |
| --- | --- |
| `format` | How the build is to be stamped; goes up when a server must do it another way |
| `build` | The build's name, as `index.html`'s `nitro-build` has it |
| `hotel` | The hotel's file in this build; `index.html` names it once and nothing else does |
| `incoming`, `outgoing` | The names of the packets the client has; a server that lacks one refuses the build |

`yarn dev` has no such file: the ids are the module they come from.

### Sending a build to a hotel

```ini
TURBO_MANIFEST_URL=https://admin.example.com/api/admin/client-build/manifest
TURBO_BUILD_TOKEN=the hotel's build token
```

With these in the repository's `.env` (or the environment), `yarn client:send` builds the client with
the stock ids, zips `dist` and sends it to the hotel. It is then under **Client → Releases** on the
hotel's panel, to be deployed to the hotel's targets, or goes live by itself where the hotel says so.
Zipping `dist` by hand and uploading it there does the same. Turbo's `docs/client-releases.md` has
the setup.

The token is made on the panel (**Client → Targets**, *Generate a build token*). Neither key starts
with `VITE_`, so neither reaches the browser: keep the token out of any `VITE_` variable.

### Building for a hotel

For a client the hotel cannot publish itself, such as one on a static host that builds from the
repository, the build takes that hotel's manifest instead (Turbo's `docs/packet-ids.md`). A plain
`yarn build-client`, or `yarn dev`, does so when the two keys above are set:

- The fetched manifest takes the committed file's place for that build and for `yarn dev`
  (`packetManifest` in `packages/nitro-react/vite.config.ts`); nothing is written to the
  repository. Without `TURBO_MANIFEST_URL` the committed file is used.
- A hotel that cannot be read, a wrong token, or a manifest without an id for a packet this client
  has **fails the build**: a client with other ids is only turned away at its hello.
- While the hotel's encryption is on, the manifest has its RSA public key too (`encryption`, a
  `modulus` and an `exponent` in hex), which the client reads as `SERVER_PUBLIC_KEY`. A client that
  has one encrypts its connection
  ([Encrypting the connection](turbo-development.md#encrypting-the-connection)). The committed file
  has none. A shuffle on the hotel's panel changes the ids and the key together.
- When the build is written it tells the hotel (`POST .../finished` with the revision). The hotel
  warns everyone online, then starts speaking the new ids and closes every connection with
  disconnect reason 122; the client loads its page again on that reason
  (`rebootForNewClient`, once a minute at most) and comes back as the new build.
- A host that publishes the output some time after the build sets `TURBO_BUILD_REPORT=off` and
  runs `yarn packets:activate` as the last step of its deploy, once the new files are live. Told
  too early, players reload into the old build and are turned away until the new one is up.
- The page is loaded again at its own address. If that address carries a single-use `sso`
  ticket, the hosting site has to issue a new one on reload, as it does for any refresh.
- Serve `index.html` uncached, so a reload gets the new build.

A build that did take the hotel's manifest says `Packet ids of revision ..., from the hotel`.

### After updating to manifest ids

Once, for a checkout or a hotel that predates the manifest:

- **Local drift scripts** (`scripts/drift/packets.py` and others under the git-ignored `scripts/`)
  that read ids from `IncomingHeader.ts` / `OutgoingHeader.ts` must read
  `packages/nitro-packets/packet-manifest.json`: the two header files hold no numbers any more.
- **Client modules** call `api.packets` with names, not headers. A module built against the old
  signature registers nothing; rebuild it with the current `client-module-sdk`.
- **The bug report and client errors plugins** on the server must register `bugreport.request`,
  `bugreport.capture` and `clienterrors.report`; the client no longer has 21000, 21001 and 21100.
- **`production.version`** in `nitro-config.json` is no longer what the server checks. Leave it as
  the Habbo release the client follows; bug reports still carry it.
- **Update client and server together**: Turbo's own packets moved to 19900-19912 in both manifests.

`yarn dev:prebundle` pre-bundles `nitro-packets` outside the plugin, so it always has the
committed ids and no encryption key; use plain `yarn dev` against a hotel that shuffled its ids.

### Plugin packets have no id in the client

A Turbo plugin's packet is not in the manifest. The server gives it a header when the plugin loads
and lists it by name in `TurboPluginMessagesMessage` (an entry with an empty `schema`);
`client-modules/pluginPackets.ts` puts each parser and composer claimed for a name at that header,
and moves it when the list changes. A client module claims its packets through `api.packets`
([client modules](client-modules.md)); the client's own two extensions of this kind claim
`bugreport.request`, `bugreport.capture` and `clienterrors.report`, the names the bug report and
client errors plugins register on the server.

## Filling in a packet

Many generated parsers and composers are empty. To complete one:

1. Read the candidate body from the corresponding path in the packet generator output directory.
   Keep the repo's id in `packet-manifest.json`; never copy the tool's `IncomingHeader.ts`,
   `OutgoingHeader.ts` or `Get*Packets.ts` maps.
2. Put the hand-edit marker at the top of the file with the first hand edit, not at the end:
   `// Body filled by hand: the packet sync must not replace it.` Its first four words are the
   `PRESERVE_MARKER` that `packages/nitro-packets/scripts/sync-generated-packets.ts` looks for.
   Renaming one `param1` is a hand edit: 44 composers once had real names and no marker, so one
   `--apply` would have reset them all. If the sync script is unavailable, finish the parser
   against AS3 manually and report that regeneration safety was not checked.
3. Rename generic parameters (`param2`) to what they mean, using the Flash parser or
   `com/sulake/habbo/session/*` for field meanings.
4. Register the class in `GetIncomingPackets.ts` / `GetOutgoingPackets.ts` and both barrels
   (`src/index.ts`, `src/incoming|outgoing/index.ts`, sorted case-insensitively). An
   unregistered packet fails at runtime with "Invalid listener: packet <name> is not registered."
5. Incoming parsers map to typed objects (`{ userId, selectedBadges: IHabboUserBadge[] }`), with
   the interface exported from the message file unless a shared parser already defines it.

A packet class is named after its name in the manifest (`IncomingHeader.CfhChatlogMessage` ->
`CfhChatlogMessage`), so that a rename in the protocol shows up as a class no header names.
When a packet disappears, delete its manifest entry, its class, its barrel lines and its registry entry together -
no commented-out registry lines, and no `class_123Composer` leftovers. `scripts/drift/packets.py`
reports classes no header names; a base class other composers extend (`UpdateWiredComposer`) is
the one legitimate exception, listed in `scripts/drift/known.py`. Older classes still carry an
`Event` infix (`AchievementsEventMessage` for `AchievementsMessage`): they are registered and in
use, so rename one only together with everything that imports it.

Bring packets in from the tool with `yarn sync-packets` in `packages/nitro-packets` when its sync
script is available (dry by default; see [development prerequisites](development.md)), never a
folder copy. The tool's tree and the repo's have grown apart in ways a copy gets wrong:

- The tool moves classes between folders (`Wiredtrading/Chests` -> `Vault`, `Data/` -> per-feature
  `Data/`). The repo keeps its own path; a second copy under the new path is a duplicate export.
- A header served by an older class name already has its packet: an empty `FigureSetIdsMessage.ts`
  in `Catalog/` shadowed the registered `FigureSetIdsEventMessage`. Before adding a class, look
  the header up in `Get*Packets.ts`.
- An existing file is only overwritten while it is still an empty stub (`Type = object`). The
  sync lists everything else that differs for a diff by hand; `--force` is for a file you have
  just read both versions of.

### The wire format is the contract

A parser that reads the wrong thing does not fail - it hands back plausible garbage, and every
field after the mistake is wrong too. `scripts/drift/wire.py` reduces each filled-in parser to
the order of its `read*` calls (helpers expanded) and each composer to the number of values it
writes, and compares them with the tool's. Its first run found fourteen packets out of step,
among them `BadgesMessage` (two ints per badge never read), `AuthenticationOKMessage` (a skipped
short array made `identityId` the array's length), the messenger's messages (typed content read
as a bare string) and `WiredMovementsMessage` (three of its four item layouts). From that:

- Finish a packet against the Flash parser, not against an older Nitro or what the server
  happened to send. When the tool and the repo disagree, the Flash parser decides: the tool gives
  up on some loops (`HeightMapUpdateMessage`) and drops helper calls
  (`WithdrawItemsFromChestComposer`), so it is evidence, not the truth.
- What Flash reads and throws away still has to be read: `UserChangeMessage` skipped a list of
  int triples and took the badges rank from the middle of it.
- Flash reads fields added to a packet over time only `if (bytesAvailable)`, each with its own
  default. Read them the same way - `AccountPreferencesMessage`'s tail, the chat messages'
  `chatBubbleWidthOverride` - so an older server still parses and a newer one is not cut short.
- A field behind a flag is `readBoolean() ? readInt() : NaN`, never a bare `readInt()`.
- A composer sends every value the Flash constructor puts in its array, defaults included
  (`BuildersClubPlaceRoomItemComposer`'s trailing `false`).
- A difference only in the shape of the code, or where the tool is wrong, goes into
  `WIRE_DIFFERENCES` in `scripts/drift/known.py` with the reason - after reading the Flash
  parser, not instead of it.

### Layouts a client asks for

From build 116 Habbo's client lists features after the four values of its hello
(`avatar_collectibles`, `paid_name_change`, `pet_inventory_locations`,
`private_marketplace_offers`, `room_dimmer_lights`, `trax_playlist_machine_id` since build 137, and
`avatar_management`, `avatar_management_state` and `avatar_roster_capacity` since build 153),
and the server sends a packet in its newer layout only to a client that named the feature. Build
116's changes are not tails read `if (bytesAvailable)`: the dimmer's presets gain a boolean inside
their loop, the room's users a block in the middle of each. A server of the plain revision never
looks at the list, so reading the newer layout from it parses garbage. The machine's id at the end of
`PlayListMessage` is such a tail, read by the bytes left as Habbo's client does.

`nitro-packets/src/ClientCapabilities.ts` holds what this session announced. The hotel's
configuration names the features its server honours (`client.capabilities`, none by default);
`setClientCapabilities` keeps those the port has ported, the hello sends them
(`ClientHelloComposer`, which sends no list at all for none), and a parser whose layout changes
reads by `hasClientCapability(...)` - never by what happens to be left in the packet. To port a
feature: write its layouts behind its name, add the name to `PORTED` in the same change, give
`nitro-packets/test/clientCapabilities.test.ts` both layouts, and record the difference from the tool in
`WIRE_DIFFERENCES`. Turbo's side is its client features (`docs/client-features.md` there): a
feature serializer per changed composer, chosen for a session that announced the feature.

Announcing a feature is a promise about the running server. One that is announced to a Turbo without
its layout gets the plain packet, which misparses: with `avatar_collectibles` the own avatar never
appears in a room. Restart Turbo with the matching change before loading the client. The hosted
configuration names build 116's five features; `trax_playlist_machine_id` is ported but not named
there yet (checked 2026-12-26), nor are build 153's three, without which the avatar switcher is not
offered.

A packet with a `TODO` or an `undefined as any` field is a generator's unfinished output: it
parses short, is registered all the same, and goes unnoticed until something consumes it (fifteen
once sat in the tree). Replace one with the tool's body (and the `Data/` helpers it imports) or
finish it; `packets.py` now reports any that appear. The tool's output is not lint-clean and
carries ActionScript idioms that compile and do nothing in JS (`(date as any).month`), so after
bringing a body in: run `eslint --fix`, fix what is left by hand, put the marker on, and check
whether the repo already has the helper under another name before keeping the tool's copy
(`RoomSettingsParser` is the tool's `GetGuestRoomResultDataParser`; `wire.py`'s `reads()` tells
you whether two parsers are the same).

`nitro-api` types that mirror packets (`IUserInfo`, `IRoomUserData`) get optional fields when a
newer packet adds them, with the slice default set alongside.
