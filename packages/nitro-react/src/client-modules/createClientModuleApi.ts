/**
 * Not Flash's: builds the `ClientModuleApi` one client module is activated with, and keeps what the
 * module added through it, so that `dispose` takes every packet, listener and entry out again when
 * the module stops.
 */
import { IMessageDataWrapper, NitroLogger } from '@nitrodevco/nitro-api';
import { ownedElementName } from '@nitrodevco/nitro-theme';

import { templatePatchReport } from '#base/client-modules/templates/patches/templatePatchReports';
import { addTemplateArrange, addTemplateBinding, addTemplatePatch } from '#base/client-modules/templates/templatePatches';
import { quitRoom } from '#base/commands/navigator/navigatorCommands';
import { createSecondaryRoom, keepRoomWhenLeft } from '#base/commands/room/secondaryRooms';
import { openClientLink } from '#base/commands/system/clientLinkCommands';
import { clientModulesStore } from '#base/context/client-modules';
import { WebSocketConnection } from '#base/context/communication';
import { notificationStore } from '#base/context/notifications';
import { getRoom } from '#base/context/room';
import { HOTEL_VIEW_BOTTOM_SLOT, systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';
import { GetSoundManager } from '#base/sound';

import { ClientModuleApi, ClientModuleDispose, ClientModulePacketValue } from './ClientModuleApi';
import { createClientModuleCapabilities } from './clientModuleCapabilities';
import { createClientModuleChannels } from './clientModuleChannels';
import { parseClientModuleCorePacket } from './clientModuleCorePackets';
import { subscribeClientModuleEvent } from './clientModuleEvents';
import { clientModuleFetch } from './clientModuleHttp';
import { getClientModuleLibraries } from './clientModuleLibraries';
import { normalizeLinkPath } from './clientModuleLinkRoutes';
import { clientModuleMenuRow, isClientModuleContextMenu } from './clientModuleMenus';
import { createClientModuleRoomPointer } from './clientModuleRoomPointer';
import { clientModuleHasPermission, getClientModuleState, subscribeClientModuleState, useClientModuleState } from './clientModuleState';
import { sendPluginMessage, subscribePluginMessage } from './pluginMessages';
import { claimPluginComposer, claimPluginParser, isPluginPacketListed } from './pluginPackets';

let nextOverlayKey = 1;
let nextIllustrationKey = 1;
let nextNotificationId = 1;
let nextHotelViewLayerKey = 1;
let nextHotelViewWidgetKey = 1;

/** Every module's channels (`api.channels`): one set for the page, so modules meet on them. */
export const clientModuleChannels = createClientModuleChannels((owner, key, error) => NitroLogger.error('ClientModules', `${owner}: a handler of channel ${key} threw`, error));

/** The Turbo extensions the modules add to the client's own (`api.capabilities`): one list for the connection. */
export const clientModuleCapabilities = createClientModuleCapabilities(flush => setTimeout(flush, 0));

/** The pointer events over the room that the room did not use (`api.room.onUnhandledPointer`), which `RoomCanvas` offers. */
export const clientModuleRoomPointer = createClientModuleRoomPointer((owner, error) => NitroLogger.error('ClientModules', `${owner}: an unhandled pointer listener threw`, error));

export const createClientModuleApi = (connection: WebSocketConnection, moduleKey: string, baseUrl: string): { api: ClientModuleApi; dispose: () => void } => {
    const store = clientModulesStore.getState();
    const disposers = new Set<ClientModuleDispose>();
    const composers = new Map<string, new (values: ClientModulePacketValue[]) => { compose: () => ClientModulePacketValue[] }>();
    const windowKey = (id: string) => `${moduleKey}/${id}`;

    /** Keeps `dispose` for the module's stop, and hands back one that also forgets it. */
    const track = (dispose: ClientModuleDispose): ClientModuleDispose => {
        let done = false;
        const once = () => {
            if (done) return;

            done = true;
            disposers.delete(once);
            dispose();
        };

        disposers.add(once);

        return once;
    };

    const warnRoom = (message: string) => NitroLogger.warn('ClientModules', `${moduleKey}: room.${message}`);

    const api: ClientModuleApi = {
        version: 1,
        minor: 0,
        key: moduleKey,
        baseUrl,
        libs: getClientModuleLibraries(),
        state: {
            get: getClientModuleState,
            subscribe: listener => track(subscribeClientModuleState(listener)),
            use: useClientModuleState,
            hasPermission: clientModuleHasPermission,
        },
        events: {
            on: (event, handler) => track(subscribeClientModuleEvent(moduleKey, event, handler)),
        },
        contextMenu: {
            add: (button) => {
                if (!isClientModuleContextMenu(button.menu)) {
                    NitroLogger.warn('ClientModules', `${moduleKey}: there is no ${String(button.menu)} menu (user, ownUser or furni).`);

                    return () => undefined;
                }

                const key = windowKey(button.id);
                const { templates, ops } = clientModuleMenuRow(button.menu, button.id, !!button.icon);
                const patches = templates.map(template => addTemplatePatch({ owner: moduleKey, template, ops }));

                store.addContextMenuItem({
                    moduleKey,
                    key,
                    row: ownedElementName(moduleKey, button.id),
                    menu: button.menu,
                    label: button.label,
                    icon: button.icon,
                    when: button.when,
                    onClick: button.onClick,
                });

                return track(() => {
                    clientModulesStore.getState().removeContextMenuItem(key);
                    patches.forEach(remove => remove());
                });
            },
        },
        chatCommands: {
            register: (command) => {
                const entry = { moduleKey, command: { ...command, name: command.name.replace(/^:/, '') } };

                store.addChatCommand(entry);

                return track(() => clientModulesStore.getState().removeChatCommand(entry));
            },
        },
        windows: {
            register: (id, component, options = {}) => {
                const key = windowKey(id);

                store.addWindow({ moduleKey, key, component, onTop: options.onTop === true, aboveOnTop: options.aboveOnTop === true });

                return track(() => clientModulesStore.getState().removeWindow(key));
            },
            open: (id, params) => clientModulesStore.getState().openWindow(windowKey(id), params),
            close: id => clientModulesStore.getState().closeWindow(windowKey(id)),
            toggle: (id, params) => {
                const { openWindows, openWindow, closeWindow } = clientModulesStore.getState();
                const key = windowKey(id);

                if (key in openWindows) closeWindow(key);
                else openWindow(key, params);
            },
        },
        toolbar: {
            add: ({ id, icon, tooltip, onClick }) => {
                const key = windowKey(id);

                store.addToolbarItem({ moduleKey, key, icon, tooltip, onClick });

                return track(() => clientModulesStore.getState().removeToolbarItem(key));
            },
        },
        meMenu: {
            add: ({ id, caption, onClick }) => {
                const key = windowKey(id);

                store.addMeMenuItem({ moduleKey, key, caption, onClick });

                return track(() => clientModulesStore.getState().removeMeMenuItem(key));
            },
            toggle: () => systemStore.getState().toggleToolbarMenu('me'),
        },
        links: {
            handle: (prefix, handle, options = {}) => {
                const path = normalizeLinkPath(options.path) || undefined;
                const handler = { moduleKey, prefix, path, handle };
                const shared = clientModulesStore.getState().linkHandlers.filter(other => (other.moduleKey !== moduleKey) && (other.prefix === prefix) && (normalizeLinkPath(other.path) === (path ?? '')));

                // Both get every such link; the inspector lists it too (`clientModuleLinkConflicts`).
                if (shared.length) NitroLogger.warn('ClientModules', `${moduleKey}: link ${prefix}${path ? `/${path}` : ''} is handled by ${[ ...new Set(shared.map(other => other.moduleKey)) ].join(', ')} too; each gets its links. Give each module a path of its own (links.handle(prefix, fn, { path })).`);

                store.addLinkHandler(handler);

                return track(() => clientModulesStore.getState().removeLinkHandler(handler));
            },
            open: link => openClientLink(connection.send, link),
        },
        packets: {
            registerParser: <T>(name: string, parse: (wrapper: IMessageDataWrapper) => T, listener: (data: T) => void) => {
                const Parser = class {
                    public parse(wrapper: IMessageDataWrapper) {
                        return parse(wrapper) as object;
                    }
                };

                Object.defineProperty(Parser, 'name', { value: `ClientModuleMessage(${name})` });

                const unclaim = claimPluginParser(name, Parser, data => listener(data as T));

                if (!unclaim) {
                    NitroLogger.warn('ClientModules', `${moduleKey}: the plugin packet ${name} already has a parser.`);

                    return undefined;
                }

                return track(unclaim);
            },
            registerComposer: (name) => {
                const Composer = class {
                    public constructor(private readonly values: ClientModulePacketValue[]) { }

                    public compose() {
                        return this.values;
                    }
                };

                Object.defineProperty(Composer, 'name', { value: `ClientModuleComposer(${name})` });

                const unclaim = claimPluginComposer(name, Composer);

                if (!unclaim) {
                    NitroLogger.warn('ClientModules', `${moduleKey}: the plugin packet ${name} already has a composer.`);

                    return undefined;
                }

                composers.set(name, Composer);

                return track(() => {
                    composers.delete(name);
                    unclaim();
                });
            },
            send: (name, ...values) => {
                const Composer = composers.get(name);

                if (!Composer) {
                    NitroLogger.warn('ClientModules', `${moduleKey}: ${name} was not registered with registerComposer.`);

                    return;
                }

                if (!isPluginPacketListed(name)) {
                    NitroLogger.warn('ClientModules', `${moduleKey}: the server lists no plugin packet ${name}; not sent.`);

                    return;
                }

                connection.send(new Composer(values));
            },
            parseCore: (header, body) => parseClientModuleCorePacket(header, body, message => NitroLogger.warn('ClientModules', `${moduleKey}: parseCore: ${message}`)) as never,
        },
        messages: {
            on: (name, handler) => track(subscribePluginMessage(moduleKey, name, handler)),
            send: (name, data) => sendPluginMessage(moduleKey, name, data),
        },
        channels: {
            publish: (key, value) => clientModuleChannels.publish(moduleKey, key, value),
            subscribe: (key, handler) => track(clientModuleChannels.subscribe(moduleKey, key, handler)),
            get: key => clientModuleChannels.get(key) as never,
        },
        capabilities: {
            declare: (name, version = 1) => {
                if (!name.length || !Number.isInteger(version) || (version < 1)) {
                    NitroLogger.warn('ClientModules', `${moduleKey}: capability ${name || '(no name)'} at version ${version} is not one (a name, and a version from 1).`);

                    return () => undefined;
                }

                const remove = clientModuleCapabilities.declare(moduleKey, name, version);

                if (!remove) {
                    NitroLogger.warn('ClientModules', `${moduleKey}: ${name} is one of the client's own capabilities.`);

                    return () => undefined;
                }

                return track(remove);
            },
            version: name => userStore.getState().turboCapabilities.get(name) ?? 0,
            subscribe: listener => track(userStore.subscribe((state, previous) => {
                if (state.turboCapabilities !== previous.turboCapabilities) listener(state.turboCapabilities);
            })),
        },
        http: {
            get: (path, query) => clientModuleFetch(connection, moduleKey, 'GET', path, { query }),
            post: (path, body) => clientModuleFetch(connection, moduleKey, 'POST', path, { body }),
            put: (path, body) => clientModuleFetch(connection, moduleKey, 'PUT', path, { body }),
            patch: (path, body) => clientModuleFetch(connection, moduleKey, 'PATCH', path, { body }),
            delete: path => clientModuleFetch(connection, moduleKey, 'DELETE', path),
        },
        config: {
            get: key => systemStore.getState().config[key],
        },
        texts: {
            get: (key, fallback = '', replacements) => {
                const { localizations, getLocalizationValue } = systemStore.getState();

                // `getLocalizationValue` answers a missing key with parameters as the key itself, as Flash does; a module's fallback is filled instead.
                if ((localizations[key] === undefined) && replacements) return Object.entries(replacements).reduce((text, [ name, value ]) => text.replaceAll(`%${name}%`, value), fallback);

                return getLocalizationValue(key, fallback, replacements);
            },
        },
        sounds: {
            play: soundId => GetSoundManager().playSound(soundId),
        },
        room: {
            avatarOverlay: (render) => {
                const key = nextOverlayKey++;

                store.addAvatarOverlay({ moduleKey, key, render });

                return track(() => clientModulesStore.getState().removeAvatarOverlay(key));
            },
            // `HabboLandingView.onToolbarClick` HTIE_ICON_RECEPTION, as the toolbar's icon does it.
            leave: () => {
                if (!getRoom()) return;

                quitRoom(connection.send);
                systemStore.getState().endRoomSession();
            },
            // `UserDefinedRoomEventsCtrl`'s look for a picked furni (`RoomObjectHighLighter.show`), single picking.
            highlightFurni: (ids) => {
                const room = getRoom();
                const marked = [ ...ids ];

                room?.objectHighLighter.showAll(marked, false, 0);

                // The room it was put on: one left since has no furni of these ids to clear.
                return track(() => {
                    if (getRoom() === room) room?.objectHighLighter.hideAll(marked, false, 0);
                });
            },
            onUnhandledPointer: listener => track(clientModuleRoomPointer.add(moduleKey, listener)),
            createSecondary: (roomId, options = {}) => {
                const room = createSecondaryRoom(moduleKey, roomId, options, warnRoom);

                if (room) track(room.dispose);

                return room;
            },
            keepWhenLeft: (options = {}) => {
                const room = keepRoomWhenLeft(moduleKey, options, warnRoom);

                if (room) track(room.dispose);

                return room;
            },
        },
        hotelView: {
            addLayer: (component, options = {}) => {
                const key = nextHotelViewLayerKey++;

                store.addHotelViewLayer({ moduleKey, key, component, replacesBackground: !!options.replacesBackground });

                return track(() => clientModulesStore.getState().removeHotelViewLayer(key));
            },
            addWidget: (slot, component) => {
                if (!Number.isInteger(slot) || (slot < 1) || (slot > HOTEL_VIEW_BOTTOM_SLOT)) {
                    NitroLogger.warn('ClientModules', `${moduleKey}: hotel view slot ${slot} is not one of 1-${HOTEL_VIEW_BOTTOM_SLOT}.`);

                    return () => undefined;
                }

                const key = nextHotelViewWidgetKey++;

                store.addHotelViewWidget({ moduleKey, key, slot, component });

                return track(() => clientModulesStore.getState().removeHotelViewWidget(key));
            },
        },
        notifications: {
            registerLayout: (name, { template, height }) => {
                store.addNotificationLayout(name, { moduleKey, template, height });

                return track(() => {
                    if (clientModulesStore.getState().notificationLayouts[name]?.moduleKey === moduleKey) clientModulesStore.getState().removeNotificationLayout(name);
                });
            },
            add: (layout, text, options = {}) => {
                const registered = clientModulesStore.getState().notificationLayouts[layout];

                if (!registered) {
                    NitroLogger.warn('ClientModules', `${moduleKey}: notification layout ${layout} is not registered.`);

                    return () => undefined;
                }

                // Namespaced like a window's key, so one module's id never takes down another's bubble.
                const id = `${moduleKey}/${options.id ?? `#${nextNotificationId++}`}`;
                const remove = () => notificationStore.getState().removeNotificationById(id);

                notificationStore.getState().addNotification(text, 'info', options.image ?? '', options.link, {
                    id,
                    stay: options.stay === true,
                    timeDisplay: options.timeDisplay,
                    template: { id: registered.template, height: registered.height },
                });

                // One that stays would outlive the module; any other times out on its own.
                return options.stay ? track(remove) : remove;
            },
            setIllustration: (resolve) => {
                const key = nextIllustrationKey++;

                store.addAlertIllustration({ moduleKey, key, resolve });

                return track(() => clientModulesStore.getState().removeAlertIllustration(key));
            },
        },
        templates: {
            patch: (template, ops, options = {}) => track(addTemplatePatch({ owner: moduleKey, template, ops, order: options.order }, { base: baseUrl })),
            bind: (template, element, binding, options) => track(addTemplateBinding(moduleKey, template, element, binding, options)),
            arrange: (template, arrange) => track(addTemplateArrange(moduleKey, template, arrange)),
            report: template => templatePatchReport(template),
        },
    };

    const dispose = () => {
        for (const disposer of [ ...disposers ]) {
            try {
                disposer();
            } catch (error) {
                NitroLogger.error('ClientModules', moduleKey, error);
            }
        }

        clientModuleChannels.removeOwner(moduleKey);
        clientModuleCapabilities.removeOwner(moduleKey);
        clientModulesStore.getState().removeModule(moduleKey);
    };

    return { api, dispose };
};
