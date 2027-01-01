/**
 * The `:words` the chat input runs itself (`runRoomChatCommand`, `runWiredChatCommand` and the chat
 * modes), as command tree entries so the completion offers them beside the server's.
 *
 * One that would do nothing for the user is left out, or has the `roomLevel` it needs. Also left out
 * are `:mail`, which opens nothing here, and those only passed on to the server (`:moonwalk`,
 * `:habnam`, `:yyxxabxa`, `:mutepets`, `:mpgame`): a server that has them lists them.
 */
import { RoomControllerLevelEnum } from '@nitrodevco/nitro-api';
import { ITurboCommand, ITurboCommandParameter, TurboCommandParameterKind, TurboCommandSuggestType } from '@nitrodevco/nitro-packets';

type Translate = (key: string, fallback?: string) => string;

export interface ChatInputClientCommandRights {
    wired: boolean;
    /** Staff have `:kick` and `:mute` run by the server. */
    staff: boolean;
    ambassador: boolean;
    vip: boolean;
    camera: boolean;
    anyRoomController: boolean;
    furniChooserAnyRoom: boolean;
    roomStateAnyRoom: boolean;
    /** What the configuration turns on. */
    news: boolean;
    expression67: boolean;
    selfDonation: boolean;
}

interface CommandOptions {
    parameters?: ITurboCommandParameter[];
    aliases?: string[];
    roomLevel?: number;
}

/** The category of what the client does on its own. */
const CATEGORY = 'Client';
const ANY_ROOM_LEVEL = -1;

const parameter = (name: string, kind: TurboCommandParameterKind, extra: Partial<ITurboCommandParameter> = {}): ITurboCommandParameter => ({
    name,
    kind,
    optional: false,
    suggest: TurboCommandSuggestType.None,
    selectors: false,
    members: [],
    ...extra,
});

const message = parameter('message', TurboCommandParameterKind.Rest);
const roomUser = parameter('who', TurboCommandParameterKind.RoomPlayer, { suggest: TurboCommandSuggestType.Client });

const clientCommand = (name: string, description: string, { parameters = [], aliases = [], roomLevel = ANY_ROOM_LEVEL }: CommandOptions = {}): ITurboCommand => ({
    name,
    aliases,
    category: CATEGORY,
    description,
    usage: [ `:${name}`, ...parameters.map(x => (x.optional ? `[${x.name}]` : `<${x.name}>`)) ].join(' '),
    roomLevel,
    operator: false,
    parameters,
});

export const chatInputClientCommands = (t: Translate, rights: ChatInputClientCommandRights): ITurboCommand[] => {
    const describe = (name: string, fallback: string) => t(`widgets.chatinput.command.${name}`, fallback);
    const command = (name: string, description: string, options?: CommandOptions) => clientCommand(name, describe(name, description), options);
    /** A mode's own word is localized too, with its colon. */
    const chatMode = (name: string, description: string, parameters: ITurboCommandParameter[]) => clientCommand(t(`widgets.chatinput.mode.${name}`, `:${name}`).slice(1), describe(name, description), { parameters });

    const guestLevel = Number(RoomControllerLevelEnum.Guest);
    const ownerLevel = Number(RoomControllerLevelEnum.RoomOwner);
    const manageFurniLevel = rights.anyRoomController ? ANY_ROOM_LEVEL : guestLevel;

    const commands = [
        chatMode('whisper', 'Whisper to someone in the room', [ roomUser, message ]),
        chatMode('shout', 'Shout to the whole room', [ message ]),
        chatMode('speak', 'Talk normally', [ message ]),
        command('idle', 'Fall asleep'),
        command('sign', 'Hold up a sign', { parameters: [ parameter('number', TurboCommandParameterKind.Integer) ] }),
        command('drop', 'Drop what you are carrying', { aliases: [ 'dropitem' ] }),
        command('ignore', 'Stop hearing someone in the room', { parameters: [ roomUser ] }),
        command('unignore', 'Hear someone in the room again', { parameters: [ roomUser ] }),
        command('visit', 'Go to the room someone is in', { parameters: [ parameter('who', TurboCommandParameterKind.Player) ] }),
        command('roomid', 'Go to a room by its id', { parameters: [ parameter('id', TurboCommandParameterKind.Integer) ] }),
        command('chooser', 'List everyone in the room'),
        command('furni', 'List the furni in the room', { roomLevel: (rights.furniChooserAnyRoom || rights.ambassador) ? ANY_ROOM_LEVEL : guestLevel }),
        command('pickall', 'Pick up all your furni in the room', { roomLevel: manageFurniLevel }),
        command('pickallbc', 'Pick up all Builders Club furni in the room', { roomLevel: manageFurniLevel }),
        command('resetscores', 'Reset the room\'s scores', { roomLevel: manageFurniLevel }),
        command('ejectall', 'Eject everyone else\'s furni from the room', { roomLevel: manageFurniLevel }),
        command('ejectpets', 'Send the pets in the room home', { roomLevel: rights.anyRoomController ? ANY_ROOM_LEVEL : ownerLevel }),
        command('floor', 'Open the floor plan editor', { aliases: [ 'bcfloor' ], roomLevel: Number(RoomControllerLevelEnum.GuildAdmin) }),
        command('reload', 'Save and reload the room; everyone re-enters', { roomLevel: rights.roomStateAnyRoom ? ANY_ROOM_LEVEL : ownerLevel }),
        command('rollback', 'Put the furni back as at the last reload', { roomLevel: rights.roomStateAnyRoom ? ANY_ROOM_LEVEL : ownerLevel }),
        command('screenshot', 'Save a picture of the room', {
            aliases: [ 'ss' ],
            parameters: [ parameter('options', TurboCommandParameterKind.Rest, { optional: true, description: describe('screenshot.options', 'view crop bg (no)avatars me nome noshadows') }) ],
        }),
        command('fullscreen', 'Turn full screen on or off', { aliases: [ 'fs' ] }),
        command('hidemouse', 'Hide or show the mouse in the room'),
        command('lang', 'Change the language', { parameters: [ parameter('language', TurboCommandParameterKind.Word) ] }),
        command('ping', 'Show your latency'),
        command('showstats', 'Show the frame rate'),
        command('fps', 'Set the highest frame rate', { parameters: [ parameter('number', TurboCommandParameterKind.Integer) ] }),
        command('shake', 'Shake the room'),
        command('flip', 'Turn the room upside down', { aliases: [ 'iddqd' ] }),
        command('demonictriggers', 'Invert the colours of the wired triggers'),
    ];

    if (rights.vip) {
        commands.push(
            command('d', 'Laugh', { parameters: [ { ...message, optional: true } ] }),
            command('kiss', 'Blow a kiss'),
            command('jump', 'Jump'),
        );

        if (rights.expression67) commands.push(command('67', 'Do the 67'));
    }

    if (!rights.staff) {
        commands.push(
            command('kick', 'Kick someone from the room', { parameters: [ roomUser ], roomLevel: guestLevel }),
            command('mute', 'Mute someone in the room for two minutes', { parameters: [ roomUser ], aliases: [ 'shutup' ], roomLevel: guestLevel }),
        );
    }

    if (rights.staff) {
        commands.push(command('uc', 'Show how the users in the room are classified', {
            parameters: [ parameter('type', TurboCommandParameterKind.Rest, { description: describe('uc.type', 'hotel <type> for the whole hotel') }) ],
        }));
    }

    if (rights.staff || rights.ambassador) {
        commands.push(
            command('anew', 'Show the new users in the room'),
            command('avisit', 'Go to a lobby for new users, or for groups', { parameters: [ parameter('group', TurboCommandParameterKind.Enumeration, { optional: true, suggest: TurboCommandSuggestType.Client, members: [ 'group' ] }) ] }),
            command('aalert', 'Send someone in the room an ambassador alert', { parameters: [ roomUser ] }),
        );
    }

    // The shorter word is the name, so that typed in full it comes first and Enter runs it.
    if (rights.camera) commands.push(command('cam', 'Open the camera', { aliases: [ 'camera' ] }));
    if (rights.news) commands.push(command('news', 'Open the community news'));
    if (rights.selfDonation) commands.push(command('donate', 'Give yourself furni to test wired chests with'));

    if (rights.wired) {
        commands.push(
            command('wired', 'Open the wired menu', { aliases: [ 'wf' ] }),
            command('variables', 'Open the wired variables', { aliases: [ 'var' ] }),
            command('inspection', 'Open the wired inspection', { aliases: [ 'inspect' ] }),
            command('playtest', 'Turn wired play test on or off'),
            command('wiredreset', 'Close the wired setup'),
        );
    }

    return commands;
};
