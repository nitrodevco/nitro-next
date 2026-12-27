/** The Variable FX view with the levelling progress's info section on top. */
import { VariableFxForm, WiredElementView } from '#base/wired';

import { WiredUsageInfoSection } from '../../../kit/WiredUsageInfoSection';
import { VariableFxView } from './VariableFxView';

export const VariableFxLevellingProgressView: WiredElementView<VariableFxForm> = props => (
    <VariableFxView
        {...props}
        topInfo={<WiredUsageInfoSection text="${wiredfurni.params.variablefx.levelling_progress.info}" />}
    />
);
