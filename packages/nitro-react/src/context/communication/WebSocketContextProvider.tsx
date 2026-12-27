/**
 * The client's one connection to the server (`HabboCommunicationManager`). It opens the socket to
 * `socket.url`, says hello, agrees on keys when the build has the hotel's public key and sends the
 * SSO ticket from the page's `sso` query, frames and parses packets and answers pings. From
 * authentication until `setReady` it holds packets both ways, so nothing is handled or sent before
 * the handlers are registered; a disconnect reason or a closed socket ends the session and shows the
 * alert.
 */
import { BinaryWriter, Byte, ClientDeviceCategoryEnum, ClientPlatformEnum, EvaWireDataWrapper, IMessageDataWrapper, IncomingPacketConstructor, IOutgoingPacket, NitroLogger, Short } from '@nitrodevco/nitro-api';
import { AuthenticationOKMessage, ClientHelloComposer, CompleteDiffieHandshakeComposer, CompleteDiffieHandshakeMessage, DisconnectReasonMessage, ErrorReportMessage, GetIncomingPackets, GetOutgoingPackets, InitDiffieHandshakeComposer, InitDiffieHandshakeMessage, PACKET_REVISION, PingMessage, PongComposer, SERVER_PUBLIC_KEY, setClientCapabilities, SSOTicketComposer } from '@nitrodevco/nitro-packets';
import { GetTickerTime } from '@nitrodevco/nitro-renderer';
import { ReactNode, useEffect, useRef, useState } from 'react';

import { DISCONNECT_REASON_SOCKET_CLOSED, getDisconnectReasonName, isConnectionClosingServerError, showConnectionClosed, showServerError, trackLoginStep } from '#base/commands';
import { recordBugReportPacket } from '#base/context/bug-report';
import { recordClientErrorBreadcrumb } from '#base/context/client-errors';
import { onboardingStore } from '#base/context/onboarding';
import { useCommunicationIncoming, useCommunicationOutgoing } from '#base/hooks/communication';
import { isPreviewHost } from '#base/utils';

import { useConfigValue } from '../system';
import { ArcFour } from './ArcFour';
import { IncomingPacketBuffer } from './IncomingPacketBuffer';
import { KeyExchange } from './KeyExchange';
import { ExtensionPacket, WebSocketContext } from './WebSocketContext';

type ProviderProps = {
    children: ReactNode;
};

type ConnectionPhase = 'idle' | 'connecting' | 'exchangingKeys' | 'authenticating' | 'awaitingHandlers' | 'ready' | 'closed';

/** The port the socket went to, the scheme's own when the URL names none. */
const socketPort = (url: string) => {
    try {
        const parsed = new URL(url);

        return parsed.port || ((parsed.protocol === 'wss:') ? '443' : '80');
    } catch {
        return '';
    }
};

export const WebSocketContextProvider = ({ children }: ProviderProps) => {
    const phase = useRef<ConnectionPhase>('idle');
    const [ renderedPhase, setRenderedPhase ] = useState<ConnectionPhase>('idle');
    const { incomingByHeader, incomingCtors, incomingHeaderByCtor, registerIncoming, unregisterIncoming, registerManyIncoming } = useCommunicationIncoming();
    const { outgoingByHeader, outgoingHeaderByComposerName, registerOutgoing, unregisterOutgoing, registerManyOutgoing } = useCommunicationOutgoing();
    const socketUrl = useConfigValue<string>('socket.url') ?? '';
    // The newer packet layouts the hotel's server honours (`ClientCapabilities.ts`); none for a server of the plain revision.
    const configuredCapabilities = useConfigValue<string[]>('client.capabilities');
    const ws = useRef<WebSocket | undefined>(undefined);
    const incomingBuffer = useRef(new IncomingPacketBuffer());
    const keyExchange = useRef<KeyExchange | undefined>(undefined);
    const outgoingCipher = useRef<ArcFour | undefined>(undefined);
    const listeners = useRef<Map<IncomingPacketConstructor<object>, Array<(data: object) => void>>>(new Map());
    const pendingClientMessages = useRef<IOutgoingPacket<object>[]>([]);
    const pendingServerMessages = useRef<IMessageDataWrapper[]>([]);
    const hasConnected = useRef<boolean>(false);

    const connect = () => {
        try {
            // The preview host never connects, whatever its config names (`previewHost`).
            if (isPreviewHost() || !socketUrl || !socketUrl.length || ws.current || hasConnected.current) return;

            hasConnected.current = true;

            trackLoginStep('client.init.socket.init');

            const socket = new WebSocket(socketUrl);

            ws.current = socket;

            socket.binaryType = 'arraybuffer';

            setPhase('connecting');

            socket.onopen = () => {
                setPhase('exchangingKeys');

                trackLoginStep('client.init.socket.ok', socketPort(socketUrl));
                trackLoginStep('client.init.handshake.start');

                writePacket(new ClientHelloComposer({
                    // The revision of the packet ids this build speaks, not Habbo's production name: a server that speaks others closes with reason 122.
                    production: PACKET_REVISION,
                    platform: 'WEB',
                    clientPlatform: ClientPlatformEnum.Unknown,
                    deviceCategory: ClientDeviceCategoryEnum.Unknown,
                    capabilities: setClientCapabilities(Array.isArray(configuredCapabilities) ? configuredCapabilities : []),
                }));

                if (!SERVER_PUBLIC_KEY) {
                    authenticate();

                    return;
                }

                const { modulus, exponent } = SERVER_PUBLIC_KEY;

                exchangeKeys(() => {
                    keyExchange.current = new KeyExchange(modulus, exponent);

                    writePacket(new InitDiffieHandshakeComposer({}));
                });
            };

            socket.onerror = (event: Event) => {
                NitroLogger.error('WebSocket error:', event);
            };

            socket.onclose = (event: CloseEvent) => {
                NitroLogger.warn('WebSocket closed:', event.code, event.reason);

                if (ws.current !== socket) return;

                closeConnection(DISCONNECT_REASON_SOCKET_CLOSED);
            };

            socket.onmessage = (event: MessageEvent<ArrayBuffer>) => {
                incomingBuffer.current.append(event.data);

                processBuffer();
            };
        } catch (err) {
            NitroLogger.error(err);
        }
    };

    /** The ticket goes out once the keys are agreed, or right after the hello when there are none to agree. */
    const authenticate = () => {
        trackLoginStep('client.init.handshake.ok');
        setPhase('authenticating');

        const params = new URLSearchParams(window.location.search);
        const sso = params.get('sso');

        if (sso && sso.length) send(new SSOTicketComposer({
            ssoTicket: sso,
            elapsedMilliseconds: GetTickerTime(),
        }));
    };

    /** Runs a step of the key exchange. One that fails ends the session: it never goes on in plaintext. */
    const exchangeKeys = (step: () => void) => {
        if (phase.current !== 'exchangingKeys') return;

        try {
            step();
        } catch (err) {
            NitroLogger.error('Key exchange failed:', err);
            closeConnection(DISCONNECT_REASON_SOCKET_CLOSED);
        }
    };

    /** Stop the session before showing the alert. */
    const closeConnection = (reason: number, reasonName = '') => {
        if (phase.current === 'closed') return;

        const socket = ws.current;

        ws.current = undefined;
        incomingBuffer.current.clear();
        keyExchange.current = undefined;
        outgoingCipher.current = undefined;
        pendingClientMessages.current = [];
        pendingServerMessages.current = [];
        setPhase('closed');
        socket?.close();
        showConnectionClosed(reason, reasonName);
    };

    const processBuffer = () => {
        try {
            // One at a time: handling a packet can turn on decryption for the ones behind it.
            for (let reader = incomingBuffer.current.next(); reader; reader = incomingBuffer.current.next()) {
                const length = reader.remaining();
                const header = reader.readShort();

                recordBugReportPacket('in', header, incomingByHeader.current.get(header)?.name ?? '', length + 4);

                dispatchWrapper(new EvaWireDataWrapper(header, reader));
            }
        } catch (err) {
            NitroLogger.error('WebSocket:', err);
            ws.current?.close();
        }
    };

    const encode = (header: number, messages: (number | string | boolean | Byte | Short | ArrayBuffer)[]) => {
        const writer = new BinaryWriter();

        writer.writeShort(header);

        for (const value of messages) {
            let type: string = typeof value;

            if (type === 'object') {
                if (value === null) type = 'null';
                else if (value instanceof Byte) type = 'byte';
                else if (value instanceof Short) type = 'short';
                else if (value instanceof ArrayBuffer) type = 'arraybuffer';
            }

            switch (type) {
                case 'undefined':
                case 'null':
                    writer.writeShort(0);
                    break;
                case 'byte':
                    writer.writeByte((value as Byte).value);
                    break;
                case 'short':
                    writer.writeShort((value as Short).value);
                    break;
                case 'number':
                    writer.writeInt(value as number);
                    break;
                case 'boolean':
                    writer.writeByte(value ? 1 : 0);
                    break;
                case 'string':
                    if (!value) writer.writeShort(0);
                    else {
                        writer.writeString(value as string, true);
                    }
                    break;
                case 'arraybuffer':
                    writer.writeBytes(value as ArrayBuffer);
                    break;
            }
        }

        const buffer = writer.getBuffer();

        return new BinaryWriter().writeInt(buffer.byteLength).writeBytes(buffer);
    };

    const processWrapper = (wrapper: IMessageDataWrapper) => {
        try {
            const ctor = incomingByHeader.current.get(wrapper.header);

            if (!ctor) {
                NitroLogger.packets('UnknownIncoming', wrapper.header);

                return;
            }

            const handlers = listeners.current.get(ctor);

            if (!handlers?.length) {
                // Still parse when packet logging is on, so the payload is visible.
                const preview = NitroLogger.LOG_PACKETS ? new ctor().parse(wrapper) : undefined;

                NitroLogger.packets('UnhandledIncoming', wrapper.header, ctor.name, preview);

                return;
            }

            const parsed = new ctor().parse(wrapper);

            NitroLogger.packets('IncomingEvent', wrapper.header, ctor.name, parsed);

            for (const handle of handlers) handle(parsed);
        } catch (err) {
            NitroLogger.error('IncomingFailed', wrapper?.header, err);
        }
    };

    const dispatchWrapper = (wrapper: IMessageDataWrapper) => {
        if (phase.current === 'closed') return;

        if (phase.current === 'awaitingHandlers') {
            NitroLogger.packets('IncomingQueued', wrapper.header);

            pendingServerMessages.current.push(wrapper);

            return;
        }

        processWrapper(wrapper);
    };

    const send = <T extends object>(...packets: IOutgoingPacket<T>[]) => {
        if (!packets?.length) return;

        if (phase.current === 'awaitingHandlers') {
            for (const item of packets) NitroLogger.packets('OutgoingQueued', item.constructor.name);

            pendingClientMessages.current.push(...packets);

            return;
        }

        sendRaw(...packets);
    };

    const sendRaw = <T extends object>(...packets: IOutgoingPacket<T>[]) => {
        if (!packets?.length) return;

        if (!ws.current || ws.current.readyState !== WebSocket.OPEN) {
            for (const item of packets) {
                NitroLogger.packets(
                    'OutgoingDropped',
                    item.constructor.name,
                    'socket not open',
                    ws.current?.readyState ?? 'no socket',
                );
            }

            return;
        }

        // The server decrypts from the moment it has our key, before we know that it has: only the
        // exchange itself (`writePacket`) may go out until then.
        if (phase.current === 'exchangingKeys') {
            for (const item of packets) NitroLogger.packets('OutgoingDropped', item.constructor.name, 'exchanging keys');

            return;
        }

        for (const outgoing of packets) writePacket(outgoing);
    };

    const writePacket = (outgoing: IOutgoingPacket<object>) => {
        try {
            const name = outgoing.constructor.name;
            const header = outgoingHeaderByComposerName.current.get(name);

            if (header == null) {
                NitroLogger.packets('UnknownOutgoing', name);

                return;
            }

            const message = outgoing.compose();
            const encoded = encode(header, message);

            NitroLogger.packets('OutgoingComposer', header, name, message);

            const buffer = encoded.getBuffer();

            recordBugReportPacket('out', header, name, buffer.byteLength);
            recordClientErrorBreadcrumb('sent', name);

            outgoingCipher.current?.process(new Uint8Array(buffer));
            ws.current?.send(buffer);
        } catch (e) {
            NitroLogger.error(e);
        }
    };

    const setPhase = (next: ConnectionPhase) => {
        phase.current = next;

        setRenderedPhase(next);
    };

    const subscribe = <T extends object>(
        event: IncomingPacketConstructor<T>,
        handler: (data: T) => void,
    ) => {
        if (!incomingCtors.current.has(event)) {
            const header = incomingHeaderByCtor.current.get(event);

            NitroLogger.error(
                'WebSocketContextProvider',
                `Invalid listener: packet ${event?.name ?? '(unknown)'} is not registered.`
                + (header != null ? ` (header: ${header})` : ''),
            );

            return () => { };
        }

        const existing = listeners.current.get(event) ?? [];

        listeners.current.set(event, [ ...existing, handler ]);

        return () => {
            const existing = listeners.current.get(event) ?? [];
            const next = existing.filter(x => x !== handler);

            if (next.length) listeners.current.set(event, next);
            else listeners.current.delete(event);
        };
    };

    const setReady = () => {
        if (phase.current !== 'awaitingHandlers') return;

        const pendingClient = pendingClientMessages.current;
        const pendingServer = pendingServerMessages.current;

        pendingServerMessages.current = [];
        pendingClientMessages.current = [];

        setPhase('ready');

        for (const wrapper of pendingServer) dispatchWrapper(wrapper);

        sendRaw(...pendingClient);
    };

    /** A client module's packet: never over one the client already has, gone again with the module. */
    const registerExtensionPacket = (packet: ExtensionPacket) => {
        const { header } = packet;

        if (packet.direction === 'incoming') {
            if (incomingByHeader.current.has(header) || incomingCtors.current.has(packet.ctor)) return undefined;

            registerIncoming(header, packet.ctor);

            return () => {
                if (incomingByHeader.current.get(header) !== packet.ctor) return;

                listeners.current.delete(packet.ctor);
                unregisterIncoming(header);
            };
        }

        if (outgoingByHeader.current.has(header) || outgoingHeaderByComposerName.current.has(packet.ctor.name)) return undefined;

        registerOutgoing(header, packet.ctor);

        return () => {
            if (outgoingByHeader.current.get(header) === packet.ctor) unregisterOutgoing(header);
        };
    };

    const state = { isAuthenticated: (renderedPhase === 'awaitingHandlers' || renderedPhase === 'ready'), isDisconnected: (renderedPhase === 'closed'), connect, send, subscribe, setReady, registerExtensionPacket };

    useEffect(() => {
        registerManyIncoming(GetIncomingPackets());
        registerManyOutgoing(GetOutgoingPackets());

        const unsubscribeInitDiffie = subscribe(InitDiffieHandshakeMessage, data => exchangeKeys(() => {
            const publicKey = keyExchange.current?.start(data.prime, data.generator);

            if (publicKey) writePacket(new CompleteDiffieHandshakeComposer({ sharedKey: publicKey }));
        }));

        const unsubscribeCompleteDiffie = subscribe(CompleteDiffieHandshakeMessage, data => exchangeKeys(() => {
            const key = keyExchange.current?.finish(data.publicKey);

            if (!key) return;

            keyExchange.current = undefined;
            outgoingCipher.current = new ArcFour(key);

            if (data.serverClientEncryption) incomingBuffer.current.decryptWith(new ArcFour(key));

            authenticate();
        }));

        // Suggested login actions are set from this packet here, before any view's handlers are
        // registered: the new user flow reads them when the hotel view comes up.
        const unsubscribeAuth = subscribe(AuthenticationOKMessage, (data) => {
            // No ticket has gone out yet, and taking this would leave the session in plaintext.
            if (phase.current === 'exchangingKeys') return;

            trackLoginStep('client.init.auth.ok');
            onboardingStore.getState().setLoginActions(data.suggestedLoginActions);
            setPhase('awaitingHandlers');
        });
        const unsubscribeDisconnect = subscribe(DisconnectReasonMessage, data => closeConnection(data.reason ?? -1, getDisconnectReasonName(data.reason ?? -1)));

        // 1001-1019 close the connection (which ends as a close no reason preceded), any other code
        // is an alert.
        const unsubscribeErrorReport = subscribe(ErrorReportMessage, (data) => {
            if (isConnectionClosingServerError(data.errorCode)) closeConnection(DISCONNECT_REASON_SOCKET_CLOSED);
            else showServerError(data.errorCode);
        });

        // Answered with an empty pong, as in Flash. `sendRaw` bypasses the pending queue so the
        // reply is never deferred: the server closes the connection (1000 "Bye") if it goes
        // unanswered.
        const unsubscribePing = subscribe(PingMessage, () => sendRaw(new PongComposer({})));

        return () => {
            unsubscribeInitDiffie();
            unsubscribeCompleteDiffie();
            unsubscribeAuth();
            unsubscribeDisconnect();
            unsubscribeErrorReport();
            unsubscribePing();
        };
    }, []);

    useEffect(() => () => {
        const socket = ws.current;

        ws.current = undefined;

        socket?.close(1000, 'Client shutting down');
    }, []);

    return (
        <WebSocketContext.Provider value={state}>
            {children}
        </WebSocketContext.Provider>
    );
};
