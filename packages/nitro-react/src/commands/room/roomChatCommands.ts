/**
 * The room chat commands (`ChatInputWidgetHandler`): a message whose first word is one of these is a
 * command, and is not said.
 *
 * Without the rights a command asks for, it does nothing and is not said either, unless Flash lets
 * it through as chat. Staff (security 4) have `:kick`, `:mute` and `:shutup` said, for the server's
 * own commands. `:d` and `;d` laugh for VIP and are said as well.
 *
 * Not ported: `:csmm`, a game centre checksum command.
 */
import { AvatarExpressionEnum, ClubLevelEnum, RoomControllerLevelEnum, RoomZoomEvent } from '@nitrodevco/nitro-api';
import { AvatarExpressionComposer, CancelTypingComposer, ChatComposer, PeerUsersClassificationComposer, RoomUsersClassificationComposer, ShoutComposer, SignComposer, StartTypingComposer, VisitUserComposer, WhisperComposer, WiredUpdateRoomComposer } from '@nitrodevco/nitro-packets';
import { GetTicker, RoomShakingEffect } from '@nitrodevco/nitro-renderer';

import { Send } from '#base/context/communication';
import { getRoom, roomStore } from '#base/context/room';
import { configBoolean, configString, systemStore } from '#base/context/system';
import { ClientGates, hasClientGate, PerkCodes, userStore } from '#base/context/user';
import { openHabboMainPage } from '#base/utils';

import { goToRoom } from '../navigator/navigatorCommands';
import { openClientLink } from '../system/clientLinkCommands';
import { showOwnPingChat } from '../system/latencyCommands';
import { activateLocalizationDefinition } from '../system/localizationCommands';
import { nextChatTrackingId, trackEventLog } from '../system/trackingCommands';
import { startTakingPhoto } from './cameraCommands';
import { openFurniChooser, openUserChooser } from './roomChooserCommands';
import { createRoomScreenshot, enableRoomFpsCounter, readRoomScreenshotOptions, toggleDemonicTriggers, toggleRoomMouseHidden } from './roomDebugCommands';
import { ambassadorAlert, dropCarryItem, ignoreUser, kickUser, muteUser, unignoreUser } from './roomUserCommands';

/** The command goes to the server as a chat message. */
const sendSpecialCommand = (send: Send, text: string) => send(new ChatComposer({ text, styleId: 0 }));

const mayManageFurni = () => {
    const { isRoomOwner, controllerLevel } = roomStore.getState();

    return isRoomOwner || hasClientGate(ClientGates.AnyRoomController) || (Number(controllerLevel) >= Number(RoomControllerLevelEnum.Guest));
};

/** Confirms, then sends the command on OK. */
const confirmSpecialCommand = (send: Send, messageKey: string, text: string) => {
    const { interpolate, showConfirm } = systemStore.getState();

    showConfirm(interpolate('${generic.alert.title}'), interpolate(`\${${messageKey}}`), () => sendSpecialCommand(send, text));
};

const roomUserByName = (name: string) => Object.values(roomStore.getState().usersByRoomObjectId).find(user => user.name === name);

const hasVip = () => Number(userStore.getState().clubLevel) >= Number(ClubLevelEnum.Vip);

const isAmbassadorOrStaff = () => userStore.getState().isAmbassador || hasClientGate(ClientGates.ChatStaffCommands);

const expression = (send: Send, type: AvatarExpressionEnum) => send(new AvatarExpressionComposer({ expressionType: type }));

const confirmWiredRoomState = (send: Send, rollback: boolean) => {
    const { interpolate, showConfirm } = systemStore.getState();
    const key = rollback ? 'wiredmenu.settings.room_state.roll_back' : 'wiredmenu.settings.room_state.reload';

    showConfirm(interpolate(`\${${key}}`), interpolate(`\${${key}.warning}`), () => send(new WiredUpdateRoomComposer({ rollback })));
};

/** With no page around the client, the community news under `url.prefix` opens in the hotel's main window. */
const openNews = () => {
    openHabboMainPage(`${configString('url.prefix')}/community/category/all/1/`);
};

const toggleFullScreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void document.documentElement.requestFullscreen().catch(() => undefined);
};

/**
 * A command's second word `x` is the selected avatar's name: `:kick x` kicks whoever is selected.
 * Returns the line as it is to be run, and said.
 */
export const withSelectedAvatarName = (text: string): string => {
    const words = text.split(' ');

    if ((words[0].charAt(0) !== ':') || (words[1] !== 'x')) return text;

    const { selectedAvatarId, usersByRoomObjectId } = roomStore.getState();
    const user = (selectedAvatarId > -1) ? usersByRoomObjectId[selectedAvatarId] : undefined;

    return user ? text.replace(' x', ` ${user.name}`) : text;
};

/** Runs `text` when it is one of these room commands; `true` when it was one. */
export const runRoomChatCommand = (send: Send, text: string): boolean => {
    const room = getRoom();

    if (!room) return false;

    const controllerLevel = Number(roomStore.getState().controllerLevel);
    const words = text.split(' ');
    const command = words[0].toLowerCase();
    const argument = words[1] ?? '';

    switch (command) {
        case ':shake':
            RoomShakingEffect.init(250, 5000);
            RoomShakingEffect.turnVisualizationOn();
            return true;
        case ':ping':
            // The user's own ping chat, showing the latency.
            showOwnPingChat();
            return true;
        case ':showstats':
            enableRoomFpsCounter();
            return true;
        case ':ss':
        case ':screenshot':
            createRoomScreenshot(readRoomScreenshotOptions(words.slice(1)));
            return true;
        case ':hidemouse':
            toggleRoomMouseHidden();
            return true;
        case ':demonictriggers':
            toggleDemonicTriggers();
            return true;
        case ':news':
            if (!configBoolean('client.news.embed.enabled')) return false;
            openNews();
            return true;
        case ':mail':
            // With no page around the client, the minimail embed opens nothing.
            return configBoolean('client.minimail.embed.enabled');
        case ':iddqd':
        case ':flip':
            // The room turned upside down.
            room.eventDispatcher.dispatchEvent(new RoomZoomEvent(room.roomId, -1, true));
            return true;
        case ':lang':
            // The texts of the hotel definition `localization.<n>` names.
            activateLocalizationDefinition(argument);
            return true;
        case ':uc':
            if (hasClientGate(ClientGates.ChatStaffCommands)) {
                if (argument === 'hotel') send(new PeerUsersClassificationComposer({ classification: words[2] ?? '' }));
                else send(new RoomUsersClassificationComposer({ classification: argument }));
            }
            return true;
        case ':anew':
            if (isAmbassadorOrStaff()) send(new RoomUsersClassificationComposer({ classification: 'new' }));
            return true;
        case ':d':
        case ';d':
            if (hasVip()) {
                expression(send, AvatarExpressionEnum.Laugh);
                trackEventLog(send, 'OwnAvatarMenu', 'chat', 'laugh');
            }
            return false;
        case ':kiss':
            if (!hasVip()) return false;
            expression(send, AvatarExpressionEnum.Blow);
            trackEventLog(send, 'OwnAvatarMenu', 'chat', 'blow');
            return true;
        case ':67':
            if ((!configBoolean('avatar.expression.67.enabled')) || !hasVip()) return false;
            expression(send, AvatarExpressionEnum.Expression67);
            trackEventLog(send, 'OwnAvatarMenu', 'chat', '67');
            return true;
        case ':jump':
            if (!hasVip()) return false;
            expression(send, AvatarExpressionEnum.Jump);
            trackEventLog(send, 'OwnAvatarMenu', 'chat', 'jump');
            return true;
        case ':kick':
        case ':shutup':
        case ':mute': {
            if (hasClientGate(ClientGates.ChatStaffCommands)) return false;

            const user = (controllerLevel >= Number(RoomControllerLevelEnum.Guest)) ? roomUserByName(argument) : undefined;

            if (user && (command === ':kick')) kickUser(send, user.webID);
            else if (user) muteUser(send, user.webID, 2);
            return true;
        }
        case 'o/':
        case '_o/':
            expression(send, AvatarExpressionEnum.Wave);
            return true;
        case ':idle':
            expression(send, AvatarExpressionEnum.Idle);
            trackEventLog(send, 'OwnAvatarMenu', 'chat', 'idle');
            return true;
        case '_b':
            expression(send, AvatarExpressionEnum.Respect);
            trackEventLog(send, 'OwnAvatarMenu', 'chat', 'respect');
            return true;
        case ':fps':
            GetTicker().maxFPS = Math.min(10000, Math.max(5, Math.trunc(Number(argument)) || 0));
            return true;
        case ':sign': {
            const signType = Math.trunc(Number(argument)) || 0;

            send(new SignComposer({ signType }));
            trackEventLog(send, 'OwnAvatarMenu', 'chat', 'sign', '', signType);
            return true;
        }
        case ':drop':
        case ':dropitem':
            dropCarryItem(send);
            return true;
        case ':reload':
        case ':rollback':
            if ((controllerLevel >= Number(RoomControllerLevelEnum.RoomOwner)) || hasClientGate(ClientGates.RoomStateAnyRoom)) confirmWiredRoomState(send, command === ':rollback');
            return true;
        case ':moonwalk':
        case ':habnam':
        case ':yyxxabxa':
        case ':mutepets':
            sendSpecialCommand(send, command);
            return true;
        case ':mpgame':
            sendSpecialCommand(send, text);
            return true;
        case ':ignore':
        case ':unignore': {
            const user = argument ? roomUserByName(argument) : undefined;

            if (user && (command === ':ignore')) ignoreUser(send, user.webID);
            else if (user) unignoreUser(send, user.webID);
            return true;
        }
        case ':floor':
        case ':bcfloor':
            if (controllerLevel >= Number(RoomControllerLevelEnum.GuildAdmin)) systemStore.getState().showWindow('floor_plan_editor');
            return true;
        case ':avisit':
            if (isAmbassadorOrStaff()) openClientLink(send, (argument === 'group') ? 'navigator/goto/predefined_group_lobby' : 'navigator/goto/predefined_noob_lobby');
            return true;
        case ':aalert': {
            const user = isAmbassadorOrStaff() ? roomUserByName(argument) : undefined;

            if (user) ambassadorAlert(send, user.webID);
            return true;
        }
        case ':visit':
            send(new VisitUserComposer({ playerName: argument }));
            return true;
        case ':roomid': {
            // The room the user is in is not entered again.
            const roomId = parseInt(argument, 10);

            if (roomId !== room.roomId) goToRoom(send, roomId);

            return true;
        }
        case ':cam':
        case ':camera':
            if (userStore.getState().perks.get(PerkCodes.Camera)?.isAllowed === true) startTakingPhoto();
            return true;
        case ':fs':
        case ':fullscreen':
            toggleFullScreen();
            return true;
        case ':donate':
            openClientLink(send, 'selfdonation/open');
            return true;
        case ':chooser':
            openUserChooser();
            return true;
        case ':furni':
            if ((controllerLevel >= Number(RoomControllerLevelEnum.Guest)) || hasClientGate(ClientGates.FurniChooserAnyRoom) || userStore.getState().isAmbassador) openFurniChooser();
            return true;
        case ':pickall':
            if (mayManageFurni()) confirmSpecialCommand(send, 'room.confirm.pick_all', ':pickall');
            return true;
        case ':pickallbc':
            if (mayManageFurni()) confirmSpecialCommand(send, 'room.confirm.pick_all_bc', ':pickallbc');
            return true;
        case ':resetscores':
            if (mayManageFurni()) confirmSpecialCommand(send, 'room.confirm.resetscores', ':resetscores');
            return true;
        case ':ejectall':
            if (mayManageFurni()) confirmSpecialCommand(send, 'room.confirm.eject_all', text);
            return true;
        case ':ejectpets':
            if (roomStore.getState().isRoomOwner || hasClientGate(ClientGates.AnyRoomController)) sendSpecialCommand(send, ':ejectpets');
            return true;
    }

    return false;
};

/** Sent with the tracking id its echo is timed by (`chatLagDetected`). */
export const sayChat = (send: Send, text: string, styleId: number) => send(new ChatComposer({ text, styleId, trackingId: nextChatTrackingId() }));

export const shoutChat = (send: Send, text: string, styleId: number) => send(new ShoutComposer({ text, styleId }));

/** To the named user only. */
export const whisperChat = (send: Send, recipientName: string, text: string, styleId: number) => send(new WhisperComposer({ recipientName, text, styleId }));

/** Shows or takes away the typing bubble. */
export const sendChatTyping = (send: Send, typing: boolean) => send(typing ? new StartTypingComposer({}) : new CancelTypingComposer({}));
