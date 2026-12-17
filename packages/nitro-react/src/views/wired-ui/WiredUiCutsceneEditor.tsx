/**
 * The editor of a wired's cutscene window - build 140's `UnknownWiredUIPreset_9c947b` with a row for each
 * choice (`UnknownWiredUIPreset_252e63`): the question's id and title, and from one to twenty choices, each
 * with its text and the id its trigger goes by, which is its number when it has none.
 */
import type { IWiredUi, IWiredUiOption } from '@nitrodevco/nitro-packets';

import { WiredAssetButton } from '#base/views/wired-setup/kit/WiredAssetButton';
import { WiredButton } from '#base/views/wired-setup/kit/WiredButton';
import { WiredSimpleList } from '#base/views/wired-setup/kit/WiredSimpleList';
import { WiredSpacer } from '#base/views/wired-setup/kit/WiredSpacer';
import { useWiredStyle } from '#base/views/wired-setup/kit/WiredStyleContext';
import { WiredText } from '#base/views/wired-setup/kit/WiredText';
import { WiredTextInput } from '#base/views/wired-setup/kit/WiredTextInput';
import { normalizeWiredUiId, WIRED_UI_ID_RESTRICT, WIRED_UI_MAX_OPTIONS } from '#base/wired';

const ID_MAX_LENGTH = 40;
const TITLE_MAX_LENGTH = 80;
const OPTION_MAX_LENGTH = 120;
const NUMBER_WIDTH = 20;
const OPTION_ID_WIDTH = 110;
const GROUP_GAP = 4;

interface WiredUiCutsceneOptionRowProps {
    index: number;
    option: IWiredUiOption;
    removable: boolean;
    onChange: (option: IWiredUiOption) => void;
    onRemove: () => void;
}

const WiredUiCutsceneOptionRow = ({ index, option, removable, onChange, onRemove }: WiredUiCutsceneOptionRowProps) => (
    <WiredSimpleList
        vertical={false}
        centerVertically
    >
        <WiredText
            text={String(index + 1)}
            bold
            mode="stretch"
            width={NUMBER_WIDTH}
        />
        <WiredTextInput
            value={option.text}
            onChange={text => onChange({ ...option, text })}
            maxCharacters={OPTION_MAX_LENGTH}
            placeholder="${wired.ui.cutscene.option_text}"
        />
        <WiredText
            text="${wired.ui.cutscene.option_id}"
            mode="stretch"
        />
        <WiredTextInput
            value={option.id}
            onChange={id => onChange({ ...option, id: normalizeWiredUiId(id) })}
            maxCharacters={ID_MAX_LENGTH}
            placeholder={String(index + 1)}
            width={OPTION_ID_WIDTH}
            restrict={WIRED_UI_ID_RESTRICT}
        />
        <WiredAssetButton
            asset="input_remove"
            tooltip="${wired.ui.cutscene.remove_option}"
            onPress={onRemove}
            disabled={!removable}
        />
    </WiredSimpleList>
);

export interface WiredUiCutsceneEditorProps {
    ui: IWiredUi;
    onChange: (patch: Partial<IWiredUi>) => void;
}

export const WiredUiCutsceneEditor = ({ ui, onChange }: WiredUiCutsceneEditorProps) => {
    const style = useWiredStyle();

    return (
        <WiredSimpleList>
            <WiredText
                text="${wired.ui.cutscene.identifier}"
                bold
                mode="stretch"
            />
            <WiredTextInput
                value={ui.uiId}
                onChange={uiId => onChange({ uiId: normalizeWiredUiId(uiId) })}
                maxCharacters={ID_MAX_LENGTH}
                placeholder="question1"
                restrict={WIRED_UI_ID_RESTRICT}
            />
            <WiredText
                text="${wired.ui.cutscene.identifier.description}"
                color={style.softTextColor}
            />
            <WiredSpacer height={GROUP_GAP} />
            <WiredText
                text="${wired.ui.title}"
                bold
                mode="stretch"
            />
            <WiredTextInput
                value={ui.title}
                onChange={title => onChange({ title })}
                maxCharacters={TITLE_MAX_LENGTH}
                placeholder="${wired.ui.cutscene.default_title}"
            />
            <WiredSpacer height={GROUP_GAP} />
            <WiredText
                text="${wired.ui.cutscene.options}"
                bold
                mode="stretch"
            />
            {ui.options.map((option, index) => (
                <WiredUiCutsceneOptionRow
                    key={index}
                    index={index}
                    option={option}
                    removable={ui.options.length > 1}
                    onChange={changed => onChange({ options: ui.options.map((each, at) => ((at === index) ? changed : each)) })}
                    onRemove={() => onChange({ options: ui.options.filter((_, at) => at !== index) })}
                />
            ))}
            {(ui.options.length < WIRED_UI_MAX_OPTIONS) && (
                <WiredButton
                    label="${wired.ui.cutscene.add_option}"
                    onPress={() => onChange({ options: [ ...ui.options, { id: '', text: '' } ] })}
                />
            )}
        </WiredSimpleList>
    );
};
