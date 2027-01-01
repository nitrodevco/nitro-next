import { ClubLevelEnum, RoomObjectUserType } from '@nitrodevco/nitro-api';
import { RefObject, useEffect, useMemo, useState } from 'react';

import { requestChatCommandSuggestions, WIRED_SELF_DONATION_ENVIRONMENT_IDS } from '#base/commands';
import { clientModuleChatCommandEntry, useClientModulesStore } from '#base/context/client-modules';
import { useWebSocketContext } from '#base/context/communication';
import { useOwnControllerLevel, useRoomStore } from '#base/context/room';
import { useConfigBoolean, useConfigValue, useTranslation } from '#base/context/system';
import { ClientGates, PerkCodes, useClientGate, useOwnClubLevel, useOwnIsAmbassador, useOwnIsAnyRoomController, useOwnPerkAllowed, useUserStore } from '#base/context/user';
import { completeChatCommand, findInvalidArguments, IChatCommandCompletion, isLoneLetterCommand, mergeChatCommands, NO_CHAT_COMMAND_COMPLETION } from '#base/utils';

import { chatInputClientCommands } from './chatInputClientCommands';

/** How long typing pauses before the server is asked what to offer (`chat.commands.v2`). */
const SUGGEST_DELAY_MS = 120;
/** An argument the server would refuse: the red of the field's own flood warning (`block_text`). */
const INVALID_ARGUMENT_COLOR = '#ff0000';

interface ChatInputCompletionOptions {
    /** The field's line, and the same line as the field last changed it (ahead of the render). */
    value: string;
    valueRef: RefObject<string>;
    cursor: number;
    focused: boolean;
    /** A suggestion taken: the line it completes to, and where the cursor goes in it. */
    onTake: (next: string, nextCursor: number) => void;
}

/**
 * The chat field's `:command` completion, not a Flash feature: the client's own `:words` and, with
 * `chat.commands.v2`, the server's commands the user may use, completed at the cursor. What only the
 * server knows is asked for once typing pauses, and arguments it would refuse are red.
 *
 * The list's keys are those of Habbo's gift window friend suggestions: Up and Down move the
 * highlight round the list, Enter takes it when it would change the line (a line already whole is
 * still sent, and so is a lone letter until the highlight moves: `:D` is a smiley), Tab always does,
 * and Escape puts the list away until the line changes.
 */
export const useChatInputCompletion = ({ value, valueRef, cursor, focused, onTake }: ChatInputCompletionOptions) => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const mayUseWired = useClientGate(ClientGates.WiredMenu);
    const isStaff = useClientGate(ClientGates.ChatStaffCommands);
    const mayListAnyFurni = useClientGate(ClientGates.FurniChooserAnyRoom);
    const mayResetAnyRoom = useClientGate(ClientGates.RoomStateAnyRoom);
    const isAnyRoomController = useOwnIsAnyRoomController();
    const isAmbassador = useOwnIsAmbassador();
    const clubLevel = useOwnClubLevel();
    const mayUseCamera = useOwnPerkAllowed(PerkCodes.Camera);
    const newsEnabled = useConfigBoolean('client.news.embed.enabled');
    const expression67Enabled = useConfigBoolean('avatar.expression.67.enabled');
    const environmentId = useConfigValue<string>('environment.id') ?? '';
    const chatCommands = useUserStore(x => x.chatCommands);
    const moduleChatCommands = useClientModulesStore(x => x.chatCommands);
    const chatCommandSuggestions = useUserStore(x => x.chatCommandSuggestions);
    const controllerLevel = useOwnControllerLevel();
    const usersByRoomObjectId = useRoomStore(x => x.usersByRoomObjectId);
    const [ highlightIndex, setHighlightIndex ] = useState(0);
    // The suggestions shown last, so the highlight goes back to the top when they change.
    const [ highlightFor, setHighlightFor ] = useState('');
    // The line the command list was put away on (Escape, a click elsewhere); it stays away until the line changes.
    const [ suggestionsDismissedFor, setSuggestionsDismissedFor ] = useState<string | null>(null);

    const roomUserNames = useMemo(() => Object.values(usersByRoomObjectId).filter(x => x.userType === RoomObjectUserType.User).map(x => x.name), [ usersByRoomObjectId ]);

    // The client's own `:words`, the client modules' (`api.chatCommands`) and, from a Turbo server, the commands it says the user may use.
    const commands = useMemo(() => mergeChatCommands(chatInputClientCommands(t, {
        wired: mayUseWired,
        staff: isStaff,
        ambassador: isAmbassador,
        vip: clubLevel >= ClubLevelEnum.Vip,
        camera: mayUseCamera,
        anyRoomController: isAnyRoomController,
        furniChooserAnyRoom: mayListAnyFurni,
        roomStateAnyRoom: mayResetAnyRoom,
        news: newsEnabled,
        expression67: expression67Enabled,
        selfDonation: WIRED_SELF_DONATION_ENVIRONMENT_IDS.includes(environmentId),
    }), mergeChatCommands(moduleChatCommands.map(entry => clientModuleChatCommandEntry(entry.moduleKey, entry.command)), chatCommands ?? [])), [ t, mayUseWired, isStaff, isAmbassador, clubLevel, mayUseCamera, isAnyRoomController, mayListAnyFurni, mayResetAnyRoom, newsEnabled, expression67Enabled, environmentId, chatCommands, moduleChatCommands ]);

    const completion = useMemo<IChatCommandCompletion>(() => (focused
        ? completeChatCommand({ text: value, cursor, commands, controllerLevel, roomUserNames, serverValues: chatCommandSuggestions })
        : NO_CHAT_COMMAND_COMPLETION), [ commands, focused, value, cursor, controllerLevel, roomUserNames, chatCommandSuggestions ]);
    // Drawn in red as it is typed.
    const invalidArguments = useMemo(() => findInvalidArguments({ text: value, commands, controllerLevel, roomUserNames })
        .map(x => ({ ...x, color: INVALID_ARGUMENT_COLOR })), [ value, commands, controllerLevel, roomUserNames ]);
    const suggestions = completion.suggestions;
    const suggestionsKey = suggestions.map(x => x.label).join('\n');

    // The first row is highlighted each time the list is rebuilt.
    if (highlightFor !== suggestionsKey) {
        setHighlightFor(suggestionsKey);
        setHighlightIndex(0);
    }

    const showSuggestions = (suggestions.length > 0) && (suggestionsDismissedFor !== value);
    const selectableSuggestions = suggestions.filter(x => x.replacement !== null).length;
    // The request by its parts: a new object asking the same thing is the same request.
    const requestCommand = completion.request?.command ?? null;
    const requestParameter = completion.request?.parameter ?? -1;
    const requestPrefix = completion.request?.prefix ?? '';
    const requestSyntax = completion.request?.syntax ?? '';
    const requestArgumentText = completion.request?.argumentText ?? '';

    /** A suggestion taken: the line becomes what it completes to, and the field keeps the keyboard. */
    const takeSuggestion = (index: number) => {
        const replacement = suggestions[index]?.replacement;

        if (replacement === null || replacement === undefined) return;

        const next = replacement;
        const nextCursor = suggestions[index]?.replacementCursor ?? next.length;
        onTake(next, nextCursor);
    };

    /** Wraps past either end of the list. */
    const moveHighlight = (step: number) => {
        let next = highlightIndex + step;

        if (next < 0) next = suggestions.length - 1;
        if (next >= suggestions.length) next = 0;

        setHighlightIndex(next);
    };

    /** The command list's keys, before the field's own. */
    const onSuggestionKey = (event: KeyboardEvent): boolean => {
        if (!showSuggestions || !selectableSuggestions) {
            if (showSuggestions && (event.key === 'Escape')) {
                setSuggestionsDismissedFor(valueRef.current);

                return true;
            }

            return false;
        }

        switch (event.key) {
            case 'ArrowUp':
                moveHighlight(-1);
                return true;
            case 'ArrowDown':
                moveHighlight(1);
                return true;
            case 'Tab':
                takeSuggestion(highlightIndex);
                return true;
            case 'Enter': {
                // A line that taking the row would not change goes as it is.
                const replacement = suggestions[highlightIndex]?.replacement;

                if ((highlightIndex === 0) && isLoneLetterCommand(valueRef.current)) return false;
                if (!replacement || (replacement.trim() === valueRef.current.trim()) || event.shiftKey) return false;

                takeSuggestion(highlightIndex);
                return true;
            }
            case 'Escape':
                setSuggestionsDismissedFor(valueRef.current);
                return true;
        }

        return false;
    };

    // What only the server knows is asked for once typing pauses; the answer lands in the user store.
    useEffect(() => {
        if (requestCommand === null) return;

        const timer = setTimeout(() => requestChatCommandSuggestions(send, requestCommand, requestParameter, requestPrefix, requestSyntax, requestArgumentText), SUGGEST_DELAY_MS);

        return () => clearTimeout(timer);
    }, [ send, requestCommand, requestParameter, requestPrefix, requestSyntax, requestArgumentText ]);

    return { invalidArguments, suggestions, showSuggestions, highlightIndex, setHighlightIndex, setSuggestionsDismissedFor, takeSuggestion, onSuggestionKey };
};
