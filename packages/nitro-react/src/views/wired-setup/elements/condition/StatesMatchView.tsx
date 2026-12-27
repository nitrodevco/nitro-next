import { StatesMatchConditionForm, WiredElementView } from '#base/wired';

import { SnapshotPartsSection } from '../shared/SnapshotPartsSection';

export const StatesMatchView: WiredElementView<StatesMatchConditionForm> = ({ form, setForm }) => (
    <SnapshotPartsSection
        form={form}
        setForm={setForm}
    />
);
