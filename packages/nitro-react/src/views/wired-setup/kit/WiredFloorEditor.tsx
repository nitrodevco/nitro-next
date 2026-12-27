/**
 * The frame around a floor drawing (`FloorEditorPreset`): the row of tool buttons above a panel in
 * which the drawing is centred.
 */
import { ReactNode } from 'react';

import { Border } from '#base/theme';

import { wiredFillLayout } from './useWiredFillLayout';
import { WiredCenteredContainer } from './WiredCenteredContainer';
import { WiredSimpleList } from './WiredSimpleList';
import { useWiredStyle } from './WiredStyleContext';

const DRAWING_MARGIN = 5;

export interface WiredFloorEditorProps {
    buttons: ReactNode;
    children?: ReactNode;
}

export const WiredFloorEditor = ({ buttons, children }: WiredFloorEditorProps) => {
    const style = useWiredStyle();

    return (
        <WiredSimpleList spacing={style.genericVerticalSpacing}>
            {buttons}
            <Border
                variant="2"
                tintColor={style.advancedBackgroundColor}
                layout={{ flexDirection: 'column', flexShrink: 0, ...wiredFillLayout('column') }}
            >
                <WiredCenteredContainer margin={DRAWING_MARGIN}>
                    {children}
                </WiredCenteredContainer>
            </Border>
        </WiredSimpleList>
    );
};
