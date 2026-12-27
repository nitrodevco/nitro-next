/**
 * One key of the variables web API add-on (`ApiKeySection`): generate, clear and copy over a
 * read-only text.
 *
 * `onChange` receives the changes the section makes itself (clear), which the add-on uses to disable
 * its bulk delete permission without a write key. A new key comes from the server, so `onGenerate`
 * only sends the request.
 */
import { useNotificationActions } from '#base/context/notifications';

import { WiredButton } from './WiredButton';
import { WiredButtonRow } from './WiredButtonRow';
import { WiredSection } from './WiredSection';
import { WiredSimpleList } from './WiredSimpleList';
import { WiredTextArea } from './WiredTextArea';

const KEY_AREA_HEIGHT = 30;

export interface WiredApiKeySectionProps {
    /** The write key's section (`true`) or the read key's. */
    write: boolean;
    value: string;
    onChange: (key: string) => void;
    onGenerate: () => void;
}

export const WiredApiKeySection = ({ write, value, onChange, onGenerate }: WiredApiKeySectionProps) => {
    const { addNotification } = useNotificationActions();
    const hasKey = (value.length > 0);

    const copyKey = () => {
        void navigator.clipboard?.writeText(value);

        addNotification('${notification.wired.copied_api_key}', 'wired');
    };

    return (
        <WiredSection title={write ? '${wiredfurni.params.web_api.write.title}' : '${wiredfurni.params.web_api.read.title}'}>
            <WiredSimpleList>
                <WiredButtonRow>
                    <WiredButton
                        label={hasKey ? '${wiredfurni.params.web_api.regenerate}' : '${wiredfurni.params.web_api.generate}'}
                        onPress={onGenerate}
                    />
                    <WiredButton
                        label="${wiredfurni.params.web_api.clear}"
                        onPress={() => onChange('')}
                        disabled={!hasKey}
                    />
                    <WiredButton
                        label="${wiredfurni.params.web_api.copy}"
                        onPress={copyKey}
                        disabled={!hasKey}
                    />
                </WiredButtonRow>
                <WiredTextArea
                    value={value}
                    onChange={onChange}
                    height={KEY_AREA_HEIGHT}
                    maxCharacters={-1}
                    editable={false}
                />
            </WiredSimpleList>
        </WiredSection>
    );
};
