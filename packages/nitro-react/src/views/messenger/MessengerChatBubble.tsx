/**
 * One run of messages in a conversation (`IlluminaChatBubbleWidget`, `illumina_chat_bubble`): the
 * sender's figure, the name, the messages and the post time, plus a note on an own message to an
 * offline friend.
 *
 * A friend's bubble is flipped, with the figure on the right. An own message is grey while it waits
 * for the server's confirmation. A habbicon is its preview at twice its size, mirrored when it faces
 * away from the bubble's side; it is empty until the habbicon assets have loaded, as in Flash.
 */
import { AvatarGenderType } from '@nitrodevco/nitro-api';
import { Texture } from 'pixi.js';

import { AvatarImage } from '#base/components/AvatarImage';
import { MessengerChatEntry } from '#base/context/messenger';
import { findTemplateChild, LayoutWindow, Template, TemplateElement, TemplateItem, TemplateWindows, ThemeImage, UpdatingTimeStampWidget } from '#base/theme';
import { shouldMirrorChatBubbleHabbicon } from '#base/utils';

export const MESSENGER_CHAT_BUBBLE_TEMPLATE = 'habbo-window-manager-com/illumina_chat_bubble_xml';

/** A text is the wrapper's width less this. */
const MESSAGE_INSET = 5;
/** The colour of an own message awaiting confirmation. */
const PENDING_COLOR = 0x8a8a8a;
const PENDING_BLEND = 0.45;
/** The size of a habbicon message. */
const HABBICON_SIZE = 80;
/** The persisted-message note's height while it shows. */
const OFFLINE_HEIGHT = 16;

/**
 * A template's copy for a friend's bubble, with `arrow_point` at `zoomX` 1, so that the two sides
 * never share an element. Made once per template.
 */
const flippedTemplates = new WeakMap<Template, Template>();

const bubbleTemplate = (template: Template, flipped: boolean): Template => {
    if (!flipped) return template;

    let made = flippedTemplates.get(template);

    if (!made) {
        const elements = structuredClone(template.elements);
        const arrow = findTemplateChild(elements, 'arrow_point');

        if (arrow) arrow.vars = { ...arrow.vars, zoom_x: 1 };

        made = { ...template, elements };
        flippedTemplates.set(template, made);
    }

    return made;
};

/** The width of the figure's window (`user_avatar`'s parent), which `bubble_wrapper` is narrower by. */
const figureWindowWidth = (template: Template): number => {
    const parentOf = (elements: readonly TemplateElement[]): TemplateElement | undefined => {
        for (const element of elements) {
            if (element.children.some(child => child.name === 'user_avatar')) return element;

            const found = parentOf(element.children);

            if (found) return found;
        }

        return undefined;
    };

    return parentOf(template.elements)?.width ?? 0;
};

/**
 * Keeps the widths as limits, so a growing child (the style 106 border at its layout's 207) never
 * widens the bubble past them. Flash sets them again on every resize; here the bubble is laid out
 * once.
 */
const pinWidth = (window: LayoutWindow | undefined, width: number) => {
    if (!window) return;

    window.minWidth = width;
    window.maxWidth = width;
    window.setWidth(width);
};

/** How a message's text is captioned: a recorded text key, or the text as written, never read as a key. */
export const messengerCaption = (text: string, localized: boolean | undefined) => {
    if (localized) return `\${${text}}`;

    // A caption starting with `${` is read as a key; the space keeps it as written.
    return text.startsWith('${') ? ` ${text}` : text;
};

export interface MessengerChatBubbleArgs {
    key: string;
    entries: readonly MessengerChatEntry[];
    flipped: boolean;
    /** The conversation item's width. */
    width: number;
    figure: string;
    gender: AvatarGenderType;
    userName: string;
    userId: number;
    /** An own message to an offline friend, who reads it later. */
    persistedForOffline: boolean;
    habbiconPreviews: Readonly<Record<number, Texture>>;
    /** Each habbicon's direction. */
    habbiconDirections: Readonly<Record<number, number>>;
    onProfile: (userId: number) => void;
}

export const messengerChatBubbleItem = (template: Template, args: MessengerChatBubbleArgs): TemplateItem => {
    const { key, entries, flipped, width, figure, gender, userName, userId, persistedForOffline, habbiconPreviews, habbiconDirections, onProfile } = args;
    const last = entries[entries.length - 1];
    // Set on each text as it goes in, before the bubble's own windows are laid out again.
    const messageWidth = width - figureWindowWidth(template) - MESSAGE_INSET;
    // The two message prototypes in `message_container`.
    const source = bubbleTemplate(template, flipped);
    const textPrototype = findTemplateChild(source.elements, 'message_template');
    const habbiconPrototype = findTemplateChild(source.elements, 'habbicon_template');

    const messages = entries.flatMap((entry, index): TemplateItem[] => {
        const pending = entry.awaitConfirmationId > 0;

        if (!textPrototype || !habbiconPrototype) return [];

        if (entry.message.habbiconId > 0) {
            const preview = habbiconPreviews[entry.message.habbiconId];

            return [ {
                key: String(index),
                from: habbiconPrototype,
                bindings: {
                    '': { visible: true, alpha: pending ? PENDING_BLEND : 1 },
                    habbicon_bitmap: {
                        children: preview && (
                            <ThemeImage
                                texture={preview}
                                width={HABBICON_SIZE}
                                height={HABBICON_SIZE}
                                scaleX={shouldMirrorChatBubbleHabbicon(habbiconDirections[entry.message.habbiconId] ?? 0, flipped) ? -1 : 1}
                                eventMode="none"
                            />
                        ),
                    },
                },
                arrange: ({ root }: TemplateWindows) => {
                    root()?.setRectangle(root()?.x ?? 0, root()?.y ?? 0, HABBICON_SIZE, HABBICON_SIZE);
                },
            } ];
        }

        return [ {
            key: String(index),
            from: textPrototype,
            bindings: { '': { caption: messengerCaption(entry.message.text, entry.message.localized), color: pending ? PENDING_COLOR : 0 } },
            arrange: ({ root }: TemplateWindows) => {
                root()?.setWidth(messageWidth);
            },
        } ];
    });

    return {
        key,
        from: source,
        bindings: {
            user_avatar: {
                children: (
                    <AvatarImage
                        figure={figure}
                        gender={gender}
                        direction={flipped ? 4 : 2}
                    />
                ),
            },
            user_name: { caption: `${userName}:` },
            user_name_region: { onPointerTap: (userId > 0) ? () => onProfile(userId) : undefined },
            message_container: { items: messages },
            // `sentAt` is a `performance.now()` time; the widget takes epoch time.
            post_time: { children: <UpdatingTimeStampWidget timeStamp={performance.timeOrigin + last.sentAt} /> },
        },
        arrange: ({ find, root }: TemplateWindows) => {
            const bubble = root();
            const wrapper = find('bubble_wrapper');
            const avatar = find('user_avatar')?.parent;
            const arrow = find('arrow_point');

            if (!bubble || !wrapper || !avatar || !arrow) return;

            pinWidth(bubble, width);
            find('offline_placeholder')?.setHeight(persistedForOffline ? OFFLINE_HEIGHT : 0);
            pinWidth(wrapper, bubble.width - avatar.width);
            pinWidth(find('message_container'), wrapper.width);
            pinWidth(find('spaced_message_container'), wrapper.width);

            if (flipped) {
                avatar.setX(bubble.width - avatar.width);
                arrow.setX(avatar.x);
                wrapper.setX(0);
            } else {
                avatar.setX(0);
                arrow.setX((avatar.x + avatar.width) - arrow.width);
                wrapper.setX(avatar.x + avatar.width);
            }
        },
    };
};
