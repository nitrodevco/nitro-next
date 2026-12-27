/**
 * Ticking a split box asks first. The confirm dialog here only reports an OK, so the box is ticked
 * once that is accepted, where Flash unticks it on anything else.
 */
import { useWindowActions } from '#base/context/system';
import { SEND_SIGNAL_OPTIONS, SendSignalActionForm, setWiredFlag, WiredElementView } from '#base/wired';

import { FlagsSection } from '../shared/FlagsSection';

const LABELS = SEND_SIGNAL_OPTIONS.map(option => `\${wiredfurni.params.signal.${option}}`);

export const SendSignalView: WiredElementView<SendSignalActionForm> = ({ form, setForm, ctx }) => {
    const { showConfirm } = useWindowActions();

    const onToggle = (id: number, selected: boolean) => {
        if (!selected) {
            setForm(current => setWiredFlag(current, id, false));

            return;
        }

        showConfirm(
            ctx.localize('wiredfurni.params.signal_warning.title'),
            ctx.localize('wiredfurni.params.signal_warning.desc'),
            () => setForm(current => setWiredFlag(current, id, true)),
        );
    };

    return (
        <FlagsSection
            title="${wiredfurni.params.signal.send_options}"
            labels={LABELS}
            flags={form.flags}
            onToggle={onToggle}
        />
    );
};
