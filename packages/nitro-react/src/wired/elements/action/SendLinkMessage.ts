/**
 * Sends a message over the WIRED Link networks of the picked Links (`wf_act_send_message`).
 *
 * Int params: `[ source ]`. 0 sends the text that fired the stack
 * (`wiredfurni.params.link.from_trigger`), 1 the custom message. String param: the custom message,
 * at most 1000 UTF-8 bytes (else `wiredfurni.params.link.message_too_large`). The picked furni are
 * the Links.
 */
import { utf8Length } from '../../common/wiredStorageLength';
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';

export const LINK_MESSAGE_FROM_TRIGGER = 0;
export const LINK_MESSAGE_CUSTOM = 1;

/** The field's limit, and `validate`'s UTF-8 byte limit. */
export const LINK_MESSAGE_MAX_LENGTH = 1000;

export interface SendLinkMessageForm {
    source: number;
    message: string;
    placeholderNames: string[];
}

export const sendLinkMessageAction: WiredElementDefinition<SendLinkMessageForm> = {
    holder: 'action',
    code: ActionTypeCodes.SEND_LINK_MESSAGE,
    createForm: triggerable => ({
        source: getWiredInt(triggerable, 0),
        message: triggerable.stringParam,
        placeholderNames: triggerable.wiredContext.textPlaceholders?.placeholderNames ?? [],
    }),
    readIntParams: form => [ form.source ],
    readStringParam: form => form.message,
    validate: (form, ctx) => ((utf8Length(form.message) > LINK_MESSAGE_MAX_LENGTH) ? ctx.localize('wiredfurni.params.link.message_too_large') : null),
    furniSelectionTitle: () => 'wiredfurni.params.link.endpoints',
    forceHidePickFurniInstructions: true,
};
