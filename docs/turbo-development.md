# Nitro and Turbo development

Read the target Turbo checkout's `AGENTS.md` and the relevant parts of `CONTEXT.md` before
changing server code; they own its architecture and contribution rules.

## Keep the environments aligned

Keep Nitro and Turbo as separate Git checkouts, at each developer's own locations. For a joint
change, record both branches and commit IDs, including uncommitted dependencies; a passing mixed
WIP does not prove that either PR works on its own.

| Contract | Nitro side | Turbo side |
| --- | --- | --- |
| Protocol revision and packet ids | `packages/nitro-packets/packet-manifest.json`, or the hotel's own, which the hotel writes into the client it publishes ([packets](packets.md#packet-ids-come-from-the-manifest)); its `revision` goes out in the hello | The hotel's stored manifest (`IPacketProtocol`), `Turbo.Protocol/default-manifest.json` until it rotates; a hello naming another revision is closed with reason 122 |
| Newer packet layouts | `client.capabilities` in the loaded client configuration, announced in the hello ([packets](packets.md#layouts-a-client-asks-for)) | The session's client features, read from the hello; a feature serializer per changed composer |
| Connection | `socket.url` | `serverOptions:WebSocketServer:listeners` and any configured proxy/TLS endpoint |
| Encryption | The hotel's public key, which comes with its packet ids ([Encrypting the connection](#encrypting-the-connection)); no key, no encryption | `Turbo:Crypto`; the key comes with the packet manifest |
| Authentication | `sso` URL query parameter sent by `SSOTicketComposer` | `SSOTicketMessageHandler` and `AuthenticationService` |
| Gamedata and assets | Loaded config URLs, asset bundles and furniture definitions | Development hotel's definitions, catalog and room models |
| Test state | Dedicated account, room and fixture | The same account and room in the configured development database |

The inspected revision is `WIN63-202609091217-117204808`, implemented under `Turbo.Protocol/`.
The two default manifests name the same packets with the same ids (`tools/server-gaps.mjs` checks);
a packet added on one side is added to the other's manifest in the same change.
Keep asset imports, configuration and database definitions consistent with the tested fixture;
see [Nitro Studio workflow](nitro-studio.md) for workspaces and versions.

## Start the development environment

From the Turbo root, install the SDK selected by `global.json`, follow its README for MySQL
setup, and bootstrap once:

```powershell
pwsh -File scripts/bootstrap.ps1
```

For bash, use `sh scripts/bootstrap.sh`. Bootstrap configures Git hooks, creates local settings if
absent, and builds the host. Set `Turbo:Database:ConnectionString` for your development database
in the ignored `appsettings.Development.json` (credentials stay out of shared files) and the
WebSocket listener for your environment, then start Turbo from its root:

```powershell
$env:DOTNET_ENVIRONMENT = 'Development'
dotnet run --project Turbo.Main/Turbo.Main.csproj
```

In bash: `DOTNET_ENVIRONMENT=Development dotnet run --project Turbo.Main/Turbo.Main.csproj`.
Use the project-scoped command; the solution may include projects core server work does not need.
Check startup logs for the loaded configuration and registered revision.

In another terminal, start the client as in [Development setup](development.md). Point the
loaded Nitro `socket.url` at Turbo's WebSocket listener, not its TCP or Orleans gateway port,
using the browser-reachable hostname and port (a bind address such as `0.0.0.0` is not one) and
the `ws`/`wss` scheme of the configured endpoint. Keep developer-specific endpoint changes out
of unrelated feature PRs.

Open the client with a fresh ticket from the development hotel's authentication workflow as
`?sso=<ticket>` (or `&sso=<ticket>` after an existing query). Nitro sends the configured revision
in `ClientHelloComposer` before the SSO packet. The inspected Turbo authentication service looks
up `SecurityTickets` and consumes unlocked tickets, so a reused ticket can fail. Ticket issuing is
environment-specific; this guide assumes no ticket API or CLI. Do not copy live tickets into
documentation, logs, screenshots or PRs.

## Encrypting the connection

The client has Habbo's key exchange: after the hello it sends `InitDiffieHandshakeComposer`, checks
the server's signed Diffie-Hellman values against the hotel's RSA public key, answers with its own
public key, and sends everything from the SSO ticket on through RC4. The server says in
`CompleteDiffieHandshakeMessage` whether it encrypts its side too.

The public key is part of the client, as Habbo's is, and comes from the hotel with its packet ids: a
hotel that publishes the client writes both into it
([packets](packets.md#one-build-serves-any-hotel)). To run it in development:

1. Turn on `Turbo:Crypto:Enabled` on the panel's Settings page.
2. Deploy the client from the panel, to a folder your machine serves. Turbo makes the key pair as it does,
   and the client has the public half.
3. For `yarn dev`, take the ids and the key from that client
   ([A dev client for a hotel that shuffled](packets.md#a-dev-client-for-a-hotel-that-shuffled)).

A client built any other way has no key and connects in plaintext, which Turbo still accepts.

A client that has the key never falls back to plaintext: a value the key did not sign closes the
connection (`Key exchange failed` in the console, with `log.error` on). That is what a client built
for another hotel, or before the hotel's key changed, does: deploy it again. The exchange is Habbo's,
for parity: use `wss` to protect a hotel's traffic.

## Trace a feature across the boundary

Directions are named from each repository's perspective:

| Flow | Nitro | Turbo |
| --- | --- | --- |
| Client request | `nitro-react/src/commands/` → `nitro-packets/src/outgoing/` and `GetOutgoingPackets.ts` | `Turbo.Protocol/Parsers/` → `Turbo.PacketHandlers/` → owning domain/grain |
| Server response | `nitro-packets/src/incoming/` and `GetIncomingPackets.ts` → React handler → store → view | Domain/grain → composer in `Turbo.Primitives/Messages/Outgoing/` → `Turbo.Protocol/Serializers/` |
| Header registration | Packet header maps and `Get*Packets.ts` registries | `Turbo.Protocol/Headers.cs` (the names) and `PacketTables.cs` (a parser or serializer for each); the ids come from the hotel's packet manifest |

Turbo speaks one protocol, the `Turbo.Protocol` project, and parser and serializer code belongs
there. Its `README.md` is the contract: how names get their headers, and what adding a packet takes.

For each changed exchange, record the header, ordered field types, array counts, optional tails,
units, trigger and expected state transition. Compare both sides against AS3 before changing a
parser to tolerate unexpected server data. A registered packet with no consumer is still an
incomplete feature. Check permissions, configuration gates and failure responses as well as the
successful path. See [packet conventions](packets.md). [Server gaps](server-gaps.md) lists the
exchanges the client implements that Turbo does not answer yet (`node tools/server-gaps.mjs`).

Keep Turbo handlers focused on orchestration. Domain/grain code owns runtime state and
persistence; do not update database rows directly to bypass it. Keep client-specific display
logic in Nitro. Check Turbo's architecture contract for the relevant domain before implementing
a fix.

## Turbo protocol extensions

The client stays a plain Habbo client against any server. Where Habbo's protocol cannot say
something, Turbo offers opt-in extensions: after the user object the client sends
`TurboClientCapabilitiesComposer`, and a Turbo server answers with
`TurboServerCapabilitiesMessage`, which `userStore.turboCapabilities` keeps. Turbo's own packets
are in the manifest like any other (19900-19912 in the stock one); another server ignores the unknown packet and
never answers. A hotel whose server objects to unknown packets sets `turbo.extensions.disabled`
and the client never asks. An extension's packets are taken only once the server has accepted it,
so a server using the same headers for something else cannot feed them in. Turbo's
`docs/client-capabilities.md` owns the wire format.

`chat.commands.v2` gives the chat input Turbo's command tree and its suggestions
(`TurboCommandTreeMessage`, `TurboCommandSuggestComposer`,
`TurboCommandSuggestionsMessage`, into `UserChatCommandsSlice`). `permission.nodes`: Turbo
sends the user's client-facing permission nodes (`TurboPermissionNodesMessage`) after
`UserRights` and on every change, into `userStore.permissionNodes`. Every security-level check
goes through a `ClientGates` entry (`src/context/user/gates/ClientGate.ts`) and `useClientGate` /
`hasClientGate`: the gate asks its node when the store has nodes, and the Flash `hasSecurity`
level otherwise. Add a new staff-only feature as a gate there, with the Flash level it ports and
the Turbo node behind it - never as a bare `securityLevel` comparison - and register the node in
Turbo with the same client level.

Three serve the plugins' client modules, see [Client modules](client-modules.md): `client.modules`
names the JavaScript modules the client loads (`TurboClientModulesMessage`), `client.messages` the
plugins' own messages and their fields (`TurboPluginMessagesMessage`), and `web.session` gets a token
for a plugin's web routes (`TurboWebSessionRequestComposer`, `TurboWebSessionMessage`).

The rest are one feature each:

- `starter.rooms`: staff take the picture the new user flow shows for a starter room, with the room
  camera (`TurboStarterRoomCameraMessage`, `TurboStarterRoomPictureComposer`).
- `notices.live`: a notice under the purse goes up or down while the client runs
  (`TurboNoticeMessage`), such as a restart's countdown.
- `effects.selected`: Habbo's own `AvatarEffectSelected`, the effect the user wears. Turbo sends it
  only to a client that asks, as the Flash client breaks on it.
- `bugreport` and `clienterrors`: two Turbo plugins' extensions, a capture of the client for a bug
  report and the errors the client logs. Their packets go by name (see [Packets](packets.md)).

## Verify the complete change

Run Nitro's [code gates](../AGENTS.md) and focused regressions. For Turbo code changes, run its
required checks from the Turbo root:

```sh
dotnet build Turbo.Main/Turbo.Main.csproj -t:TurboCloudFastCheck
dotnet build Turbo.Main/Turbo.Main.csproj -t:TurboCloudQualityGate
```

These are build/format/analyzer gates, not evidence that a gameplay exchange works; the target
checkout's instructions name any further domain verification. Do not run database migrations or
alter a shared fixture to get a check green without the appropriate authorization.

For a joint feature, verify the actual request/response on a dedicated development account and
room. Exercise one relevant failure or permission case and lifecycle behavior such as
leaving/re-entering a room or reconnecting; check persistence, if the change has it, through the
supported lifecycle. Packet injection isolates client handling; it does not prove Turbo emits
the right response. For rendering changes, also use [renderer verification](renderer-parity.md).

Batch server changes before restarting the development host, then reconnect Nitro with a fresh
ticket as needed. Do not terminate an unidentified process. Record which commits and fixture were
actually running. Keep diagnostic reports under ignored `tmp/`, with credentials and personal data
removed.

## Diagnose the failing layer

| Symptom | Check first |
| --- | --- |
| Socket never opens | Loaded `socket.url`, WebSocket listener, port conflicts and TLS/proxy configuration |
| Login stops at the key exchange | The client has another key than the hotel has now: publish or build it again ([Encrypting the connection](#encrypting-the-connection)) |
| Socket opens but login fails | Matching revision, ticket for this database, ticket consumption and SSO handler logs |
| Login works but an action does nothing | Outgoing registration, Turbo parser/handler mapping, permission/configuration gates |
| Server sends data but UI does not update | Field order/types, incoming registration, subscription and current store state |
| Furniture appears incorrectly or assets return 404 | Nitro Studio workspace, generated URLs, imported definitions, bundles and room fixture |
| Change disappears after re-entry | Owning grain, persistence path, reset/reload behavior and cached state |

## Cross-repository handoff

Include the two commit IDs, dependent PRs and merge order, changed packet/configuration contracts,
any database or asset prerequisites, fixture setup, checks run and remaining gaps. State whether
either side remains compatible on its own. Keep machine-specific checkout locations and live
session details in local task notes.
