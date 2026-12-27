import { SetFurniStateToActionForm, WiredElementView } from '#base/wired';

import { SnapshotPartsSection } from '../shared/SnapshotPartsSection';

export const SetFurniStateToView: WiredElementView<SetFurniStateToActionForm> = ({ form, setForm }) => (
    <SnapshotPartsSection
        form={form}
        setForm={setForm}
    />
);
