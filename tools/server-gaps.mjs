/**
 * Server gaps: the packets the client uses that the Turbo checkout does not answer. For every
 * composer the client sends, whether Turbo registers a parser for it and a handler for the
 * message the parser builds; for every message the client listens to, whether Turbo registers a
 * serializer for it and refers to that composer anywhere outside the protocol's
 * registration, the message primitives and the tests (a composer nothing refers to is never sent).
 * Packets are matched by name, as the packet manifest names them on both sides: the client's
 * `XComposer` is Turbo's `XMessageEvent`, its `XMessage` Turbo's `XMessageComposer`.
 *
 * It first compares the two manifests (`nitro-packets/packet-manifest.json`, Turbo's
 * `Turbo.Protocol/default-manifest.json`): a name or a stock id only one of them has is drift that
 * a build against a hotel fails on, so it is reported before anything else and exits 1.
 *
 * A packet counts as used by the client when its class name appears in nitro-react's source. A
 * Turbo composer counts as sent when anything refers to it, which can over-count (a method nothing
 * calls) but never misses a target-typed `new()`. See docs/server-gaps.md for how to read it.
 *
 *   node tools/server-gaps.mjs <turbo-cloud checkout>      (or TURBO_ROOT=<checkout>)
 *   node tools/server-gaps.mjs <checkout> --json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packages = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'packages');
const args = process.argv.slice(2);
const turbo = args.find(arg => !arg.startsWith('--')) ?? process.env.TURBO_ROOT;
const asJson = args.includes('--json');

if (!turbo || !fs.existsSync(turbo)) {
    console.error('Usage: node tools/server-gaps.mjs <turbo-cloud checkout>  (or set TURBO_ROOT)');
    process.exit(1);
}

// `.claude` holds agents' worktrees of the checkout: their copies would count as the checkout's own code.
const SKIPPED_DIRECTORIES = [ 'node_modules', 'dist', 'bin', 'obj', '.git', '.claude' ];

const walk = (dir, pattern) => (fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => (entry.isDirectory()
            ? (SKIPPED_DIRECTORIES.includes(entry.name) ? [] : walk(path.join(dir, entry.name), pattern))
            : (pattern.test(entry.name) ? [ path.join(dir, entry.name) ] : [])))
    : []);
const read = file => fs.readFileSync(file, 'utf8');
const slash = file => file.split(path.sep).join('/');

// --- the client
const manifest = JSON.parse(read(path.join(packages, 'nitro-packets/packet-manifest.json')));
const registryOf = (file, kind) => new Map([ ...read(file).matchAll(new RegExp(`${kind}\\.(\\w+)\\]: (\\w+),`, 'g')) ].map(m => [ m[1], m[2] ]));

const incomingHeaders = new Map(Object.entries(manifest.incoming));
const outgoingHeaders = new Map(Object.entries(manifest.outgoing));
const incoming = registryOf(path.join(packages, 'nitro-packets/src/GetIncomingPackets.ts'), 'IncomingHeader');
const outgoing = registryOf(path.join(packages, 'nitro-packets/src/GetOutgoingPackets.ts'), 'OutgoingHeader');

const clientRoot = path.join(packages, 'nitro-react/src');
const clientFiles = walk(clientRoot, /\.(ts|tsx)$/).map(file => ({ file: slash(path.relative(clientRoot, file)), text: read(file) }));
const clientUses = name => clientFiles.filter(({ text }) => new RegExp(`\\b${name}\\b`).test(text)).map(({ file }) => file);

const parserFiles = walk(path.join(packages, 'nitro-packets/src/incoming'), /\.ts$/);
/** A message with fields: the client's parser reads something. */
const clientParserReads = (name) => {
    const file = parserFiles.find(candidate => path.basename(candidate, '.ts') === name);

    return !!file && /wrapper\.read|Parse\w*\(wrapper|Parser\(wrapper|\.parse\(wrapper/.test(read(file));
};

// --- Turbo
const protocolDir = path.join(turbo, 'Turbo.Protocol');

if (!fs.existsSync(path.join(protocolDir, 'Headers.cs'))) {
    console.error(`No Turbo protocol (Turbo.Protocol/Headers.cs) under ${turbo}`);
    process.exit(1);
}

// The two manifests name the same packets with the same stock ids, or a client built for a hotel is turned away.
const turboManifest = JSON.parse(read(path.join(protocolDir, 'default-manifest.json')));
const manifestDrift = [];

if (manifest.revision !== turboManifest.revision) manifestDrift.push(`revision: the client's ${manifest.revision}, Turbo's ${turboManifest.revision}`);

for (const side of [ 'incoming', 'outgoing' ]) {
    for (const name of new Set([ ...Object.keys(manifest[side]), ...Object.keys(turboManifest[side]) ])) {
        const [ ours, theirs ] = [ manifest[side][name], turboManifest[side][name] ];

        if (ours !== theirs) manifestDrift.push(`${side} ${name}: ${ours ?? 'not in the client\'s manifest'} / ${theirs ?? 'not in Turbo\'s manifest'}`);
    }
}

const headersCs = read(path.join(protocolDir, 'Headers.cs'));
const section = (from, to) => headersCs.slice(headersCs.indexOf(from), to ? headersCs.indexOf(to) : undefined);
const constsOf = text => new Set([ ...text.matchAll(/const string (\w+) =/g) ].map(m => m[1]));
const turboEvents = constsOf(section('class MessageEvent', 'class MessageComposer'));
const turboComposers = constsOf(section('class MessageComposer'));
/** A packet the client sends, as Turbo names what it reads; one it receives, as Turbo names what it writes. */
const turboEventOf = name => name.replace(/Composer$/, 'MessageEvent');
const turboComposerOf = name => name.replace(/Message$/, 'MessageComposer');

const tablesCs = read(path.join(protocolDir, 'PacketTables.cs'));
const turboParsers = new Map([ ...tablesCs.matchAll(/ids\.Incoming\(MessageEvent\.(\w+)\),\s*new (\w+)\(\)/g) ].map(m => [ m[1], m[2] ]));
const turboSerializers = new Map();

for (const m of tablesCs.matchAll(/typeof\((\w+)\),\s*new \w+\(\s*ids\.Outgoing\(MessageComposer\.(\w+)\)/g)) {
    if (!turboSerializers.has(m[2])) turboSerializers.set(m[2], []);
    turboSerializers.get(m[2]).push(m[1]);
}

const turboFiles = walk(turbo, /\.cs$/).map(file => ({ file: slash(file), text: read(file) }));

/** Parser class -> the message it builds: `new XMessage`, a `typeof(XMessage)` for the wired parsers' base, else its name less `Parser`. */
const parserMessage = new Map();

for (const { file, text } of turboFiles) {
    if (!file.includes('/Parsers/')) continue;

    const parser = text.match(/class (\w+)\s*:[^{]*\bIParser\b/);

    if (!parser) continue;

    const message = text.match(/new (\w+Message)\b/) ?? text.match(/typeof\((\w+Message)\)/);

    parserMessage.set(parser[1], message ? message[1] : parser[1].replace(/Parser$/, ''));
}

const handled = new Set(turboFiles.flatMap(({ text }) => [ ...text.matchAll(/(?:IMessageHandler|\w+MessageHandler)<(\w+)>/g) ].map(m => m[1])));
const outsideRegistration = turboFiles.filter(({ file }) => !file.includes('/Turbo.Protocol/') && !file.includes('/Turbo.Primitives/Messages/') && !file.includes('/Turbo.Tests/'));
const referenced = name => outsideRegistration.some(({ text }) => new RegExp(`\\b${name}\\b`).test(text));

// --- compare
const sends = [];
const listens = [];

for (const [ name, cls ] of [ ...outgoing ].sort()) {
    const where = clientUses(cls);

    if (!where.length) continue;

    const event = turboEventOf(name);
    let status;

    if (!turboEvents.has(event)) status = 'no Turbo header';
    else if (!turboParsers.has(event)) status = 'no parser';
    else if (!handled.has(parserMessage.get(turboParsers.get(event)))) status = 'no handler';

    if (status) sends.push({ packet: cls, header: outgoingHeaders.get(name), status, where });
}

for (const [ name, cls ] of [ ...incoming ].sort()) {
    const where = clientUses(cls).filter(file => !file.endsWith('index.ts'));

    if (!where.length) continue;

    const composer = turboComposerOf(name);
    const registered = turboSerializers.get(composer) ?? [];
    let status;

    if (!turboComposers.has(composer)) status = 'no Turbo header';
    else if (!registered.length) status = 'no serializer';
    else if (!registered.some(referenced)) status = 'never sent';

    if (status) listens.push({ packet: cls, header: incomingHeaders.get(name), status, fields: clientParserReads(cls), where });
}

if (asJson) {
    console.log(JSON.stringify({ manifestDrift, sends, listens }, null, 2));
} else {
    if (manifestDrift.length) {
        console.log(`## The packet manifests differ (client / Turbo): ${manifestDrift.length}`);
        for (const line of manifestDrift) console.log(line);
        console.log('');
    }

    console.log(`## Sent by the client, not handled by Turbo: ${sends.length}`);
    for (const entry of sends) console.log(`${entry.status.padEnd(16)} ${entry.packet} (${entry.header})  - ${entry.where.slice(0, 2).join(', ')}`);
    console.log(`\n## Listened to by the client, never sent by Turbo: ${listens.length}`);
    for (const entry of listens) console.log(`${entry.status.padEnd(16)} ${entry.packet} (${entry.header})  - ${entry.where.slice(0, 2).join(', ')}`);
}

if (manifestDrift.length) process.exitCode = 1;
