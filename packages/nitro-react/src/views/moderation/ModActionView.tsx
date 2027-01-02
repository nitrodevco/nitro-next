import { useState } from 'react';

import { giveDefaultSanction, MOD_ACTIONS, modActionForTopic, requestUserSanction, sendModAction } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useHelpStore } from '#base/context/help';
import { moderationFrame, moderationWindowKey, useModerationActions, useModerationStore } from '#base/context/moderation';
import { useTranslation, useWindowActions } from '#base/context/system';
import { TemplateWindow } from '#base/theme';

/**
 * The mod action window (`ModActionCtrl`, `modact_summary`), opened from the user info: a call for
 * help topic and a sanction are picked. Picking a topic picks the sanction the hotel maps it to and
 * asks for the account's default sanction, which labels and enables "Default sanction". "Custom
 * sanction" holds alert, ban and kick to the init's permissions and requires a message. Both send
 * the call for help the window was opened from, if any.
 */
export const ModActionView = ({ userId, userName, issueId }: { userId: number; userName: string; issueId?: number }) => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const init = useModerationStore(x => x.init);
    const defaultSanction = useModerationStore(x => x.defaultSanctions[userId]);
    const categories = useHelpStore(x => x.callForHelpCategories);
    const { showSimpleAlert } = useWindowActions();
    const { closeWindow } = useModerationActions();
    const [ topic, setTopic ] = useState(-1);
    const [ action, setAction ] = useState(-1);
    const [ text, setText ] = useState('');
    const close = () => closeWindow({ kind: 'modAction', userId, userName });
    const [ frame ] = useState(() => moderationFrame(moderationWindowKey({ kind: 'modAction', userId, userName }), close));

    const topicIds = categories.flatMap(category => category.topics.map(x => x.id));
    const alert = (message: string) => showSimpleAlert({ caption: 'Alert', message });

    const selectTopic = (index: number) => {
        setTopic(index);
        setAction(modActionForTopic(topicIds[index], action));
        requestUserSanction(send, userId, topicIds[index]);
    };

    const giveDefault = () => {
        if (topic < 0) return alert('Please select a topic.');

        giveDefaultSanction(send, userId, topicIds[topic], text, issueId);
        close();
    };

    const giveCustom = () => {
        if (topic < 0) return alert('Please select a topic.');
        if (action < 0) return alert('Please select a sanction.');
        if (!init) return;

        const refused = sendModAction(send, init, MOD_ACTIONS[action], userId, topicIds[topic], text, issueId);

        if (refused) return alert(refused);

        close();
    };

    return (
        <TemplateWindow
            id="habbo-moderation-com/modact_summary_xml"
            frame={frame}
            bindings={{
                '': { caption: `Mod action on: ${userName}` },
                cfh_topics: { options: topicIds.map(id => t(`help.cfh.topic.${id}`)), selection: topic, onSelect: selectTopic },
                sanction_type: { options: MOD_ACTIONS.map(x => x.name), selection: action, onSelect: setAction },
                message_input: { onChange: setText },
                default_sanction_label: defaultSanction ? { caption: defaultSanction } : {},
                default_sanction_button: { disabled: !defaultSanction, onPointerTap: () => defaultSanction && giveDefault() },
                custom_sanction_button: { onPointerTap: giveCustom },
            }}
        />
    );
};
