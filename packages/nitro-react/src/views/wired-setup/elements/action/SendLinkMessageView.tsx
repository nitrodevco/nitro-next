import { RoomChatTypeEnum } from '@nitrodevco/nitro-api';

import { LINK_MESSAGE_CUSTOM, LINK_MESSAGE_FROM_TRIGGER, LINK_MESSAGE_MAX_LENGTH, SendLinkMessageForm, WiredElementView } from '#base/wired';

import { WiredMessageEditor } from '../../kit/WiredMessageEditor';
import { WiredRadioGroup } from '../../kit/WiredRadioGroup';
import { WiredSection } from '../../kit/WiredSection';

/** The message field's height. */
const MESSAGE_HEIGHT = 60;
const MESSAGE_MAX_LINES = -1;
const PREVIEW = { styleId: 211, bubbleWidth: 0, chatType: RoomChatTypeEnum.Speak };

export const SendLinkMessageView: WiredElementView<SendLinkMessageForm> = ({ form, setForm }) => (
    <>
        <WiredSection title="${wiredfurni.params.link.message_source}">
            <WiredRadioGroup
                options={[ { id: LINK_MESSAGE_FROM_TRIGGER, label: '${wiredfurni.params.link.from_trigger}' }, { id: LINK_MESSAGE_CUSTOM, label: '${wiredfurni.params.link.custom_message}' } ]}
                selected={form.source}
                onSelect={source => setForm({ source })}
            />
        </WiredSection>
        <WiredSection
            title="${wiredfurni.params.message}"
            disabled={form.source !== LINK_MESSAGE_CUSTOM}
        >
            <WiredMessageEditor
                value={form.message}
                onChange={message => setForm({ message })}
                height={MESSAGE_HEIGHT}
                maxLines={MESSAGE_MAX_LINES}
                maxCharacters={LINK_MESSAGE_MAX_LENGTH}
                placeholderNames={form.placeholderNames}
                preview={PREVIEW}
            />
        </WiredSection>
    </>
);
