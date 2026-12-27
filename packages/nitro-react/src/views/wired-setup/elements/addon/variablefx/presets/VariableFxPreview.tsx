/**
 * The live preview of a Variable FX add-on: the effect drawn by the room's own renderer, animated,
 * at twice its size when that fits.
 *
 * The preview block owns the `VariableFxPreviewController`; this hands it every state, and it
 * rebuilds only when `refreshKey` changed and stops on unmount.
 */
import { useEffect, useSyncExternalStore } from 'react';

import { Box, ThemeImage } from '#base/theme';
import { VARIABLE_FX_PREVIEW_HEIGHT, VARIABLE_FX_PREVIEW_WIDTH, VariableFxPreviewController, VariableFxState } from '#base/wired';

import { useWiredDisabled, wiredDisabledAlpha } from '../../../../kit/useWiredDisabled';

export interface VariableFxPreviewProps {
    controller: VariableFxPreviewController;
    state: VariableFxState;
    /** Changes whenever the preview must be rebuilt from `state`. */
    refreshKey: string;
}

export const VariableFxPreview = ({ controller, state, refreshKey }: VariableFxPreviewProps) => {
    const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
    const disabled = useWiredDisabled();

    useEffect(() => controller.refresh(state, refreshKey), [ controller, state, refreshKey ]);

    useEffect(() => () => controller.dispose(), [ controller ]);

    // A replaced texture is destroyed only once React has committed the one that replaces it.
    useEffect(() => controller.releaseRetired(), [ controller, snapshot ]);

    return (
        <Box layout={{ width: VARIABLE_FX_PREVIEW_WIDTH, height: VARIABLE_FX_PREVIEW_HEIGHT, flexShrink: 0, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
            {snapshot.texture && (
                <ThemeImage
                    texture={snapshot.texture}
                    scale={snapshot.zoom}
                    alpha={wiredDisabledAlpha(disabled)}
                />
            )}
        </Box>
    );
};
