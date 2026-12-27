/**
 * The footer of the wired setup dialog and of the ubuntu wired trading windows (`FooterPreset`): a
 * splitter over "ready" and "cancel", in the style of the enclosing `WiredStyleProvider`.
 */
import { WiredButton } from './WiredButton';
import { WiredButtonRow } from './WiredButtonRow';
import { WiredSimpleList } from './WiredSimpleList';
import { WiredSplitter } from './WiredSplitter';
import { useWiredStyle } from './WiredStyleContext';

export interface WiredFooterProps {
    onSave: () => void;
    onCancel: () => void;
    saveDisabled?: boolean;
    /** `${wiredfurni.ready}` by default. */
    saveCaption?: string;
    splitterVisible?: boolean;
}

export const WiredFooter = ({ onSave, onCancel, saveDisabled = false, saveCaption = '${wiredfurni.ready}', splitterVisible = true }: WiredFooterProps) => {
    const style = useWiredStyle();

    return (
        <WiredSimpleList spacing={style.sectionSpacing}>
            {splitterVisible && <WiredSplitter />}
            <WiredSimpleList layout={{ paddingLeft: style.sectionLeftRightMargin, paddingRight: style.sectionLeftRightMargin }}>
                <WiredButtonRow>
                    <WiredButton
                        label={saveCaption}
                        onPress={onSave}
                        disabled={saveDisabled}
                    />
                    <WiredButton
                        label="${cancel}"
                        onPress={onCancel}
                    />
                </WiredButtonRow>
            </WiredSimpleList>
        </WiredSimpleList>
    );
};
