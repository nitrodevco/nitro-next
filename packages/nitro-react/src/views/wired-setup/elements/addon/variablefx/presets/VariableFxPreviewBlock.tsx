/**
 * The block around the live preview, with its title, zoom label and randomize button. It owns the
 * preview's controller, which the randomize button calls and the zoom label follows.
 */
import { useState, useSyncExternalStore } from 'react';

import { Box } from '#base/theme';
import { VariableFxPreviewController, VariableFxState, WiredElementContext } from '#base/wired';

import { WiredAssetButton } from '../../../../kit/WiredAssetButton';
import { WiredSimpleList } from '../../../../kit/WiredSimpleList';
import { useWiredStyle } from '../../../../kit/WiredStyleContext';
import { WiredText } from '../../../../kit/WiredText';
import { VariableFxPreview } from './VariableFxPreview';

const HEIGHT = 112;
const TITLE_INSET = 6;
const ZOOM_RIGHT = 6;
const BUTTON_RIGHT = 5;
const BUTTON_BOTTOM = 5;

export interface VariableFxPreviewBlockProps {
    state: VariableFxState;
    refreshKey: string;
    ctx: WiredElementContext;
}

export const VariableFxPreviewBlock = ({ state, refreshKey, ctx }: VariableFxPreviewBlockProps) => {
    const style = useWiredStyle();
    const [ controller ] = useState(() => new VariableFxPreviewController());
    const { zoom } = useSyncExternalStore(controller.subscribe, controller.getSnapshot);

    return (
        <Box layout={{ position: 'relative', height: HEIGHT, flexShrink: 0, alignItems: 'center', justifyContent: 'center' }}>
            <VariableFxPreview
                controller={controller}
                state={state}
                refreshKey={refreshKey}
            />
            <Box layout={{ position: 'absolute', left: TITLE_INSET, right: ZOOM_RIGHT, top: TITLE_INSET, flexDirection: 'column', alignItems: 'stretch' }}>
                <WiredSimpleList
                    vertical={false}
                    spacing={style.genericHorizontalSpacing}
                >
                    <WiredText
                        text="${wiredfurni.params.variablefx.preview}"
                        bold
                        color={style.softTextColor}
                    />
                    <WiredText
                        text={ctx.localize('wiredfurni.params.variablefx.preview.zoom', { level: String(zoom) })}
                        mode="stretch"
                        color={style.softTextColor}
                    />
                </WiredSimpleList>
            </Box>
            <Box layout={{ position: 'absolute', right: BUTTON_RIGHT, bottom: BUTTON_BOTTOM }}>
                <WiredAssetButton
                    asset="variablefx_randomize"
                    tooltip="${wiredfurni.params.variablefx.preview.randomize}"
                    onPress={() => controller.randomize(state)}
                />
            </Box>
        </Box>
    );
};
