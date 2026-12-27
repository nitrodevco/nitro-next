import { ReceiveLinkMessageForm, WiredElementView } from '#base/wired';

import { WiredSection } from '../../kit/WiredSection';
import { useWiredStyle } from '../../kit/WiredStyleContext';
import { WiredText } from '../../kit/WiredText';

export const ReceiveLinkMessageView: WiredElementView<ReceiveLinkMessageForm> = () => {
    const style = useWiredStyle();

    return (
        <WiredSection title="${wiredfurni.params.general_box_info}">
            <WiredText
                text="${wiredfurni.params.link.receive_message_info}"
                color={style.softTextColor}
            />
        </WiredSection>
    );
};
