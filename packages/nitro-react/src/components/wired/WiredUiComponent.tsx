/**
 * The windows the room's wired have open for the user, the safety warning before the first of them, and the
 * editor of such a furni - what build 140's `UnknownClass_875458` shows. A window shown again starts over,
 * which its number in the key does.
 */
import { WIRED_UI_CUTSCENE, WIRED_UI_KEYBOARD } from '@nitrodevco/nitro-packets';

import { acknowledgeWiredUiSafetyWarning } from '#base/commands';
import { useCinematicControlled } from '#base/context/room';
import { useWiredStore } from '#base/context/wired';
import { WiredUiCutsceneView } from '#base/views/wired-ui/WiredUiCutsceneView';
import { WiredUiDialogView } from '#base/views/wired-ui/WiredUiDialogView';
import { WiredUiEditorView } from '#base/views/wired-ui/WiredUiEditorView';
import { WiredUiKeyboardView } from '#base/views/wired-ui/WiredUiKeyboardView';
import { WiredUiSafetyWarningView } from '#base/views/wired-ui/WiredUiSafetyWarningView';
import type { WiredUiWindow } from '#base/wired';

const WiredUiWindowView = ({ window, cinematicBars }: { window: WiredUiWindow; cinematicBars: boolean }) => {
    switch (window.ui.type) {
        case WIRED_UI_KEYBOARD: return <WiredUiKeyboardView ui={window.ui} />;
        case WIRED_UI_CUTSCENE: return (
            <WiredUiCutsceneView
                window={window}
                cinematicBars={cinematicBars}
            />
        );
        default: return <WiredUiDialogView ui={window.ui} />;
    }
};

export const WiredUiComponent = () => {
    const windows = useWiredStore(x => x.wiredUiWindows);
    const editor = useWiredStore(x => x.wiredUiEditor);
    const safetyWarningVisible = useWiredStore(x => x.wiredUiSafetyWarningVisible);
    // A wired moving the room's camera draws bars over it, which a cutscene keeps clear of.
    const cinematicBars = useCinematicControlled();

    return (
        <>
            {Object.values(windows).map(window => (
                <WiredUiWindowView
                    key={`${window.ui.furniId}-${window.sequence}`}
                    window={window}
                    cinematicBars={cinematicBars}
                />
            ))}
            {editor && (
                <WiredUiEditorView
                    key={editor.sequence}
                    ui={editor.ui}
                />
            )}
            {safetyWarningVisible && <WiredUiSafetyWarningView onConfirm={acknowledgeWiredUiSafetyWarning} />}
        </>
    );
};
