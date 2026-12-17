/**
 * `UnknownDefaultActionType_0b1060.buildInputs` (build 140, "move towards") - the usage info and the
 * tiles to move, folded.
 */
import { MOVE_TOWARDS_MAX_TILES, MOVE_TOWARDS_MIN_TILES, type MoveTowardsActionForm, type WiredElementView } from '#base/wired';

import { WiredNamedNumberInput } from '../../kit/WiredNamedNumberInput';
import { WiredSection } from '../../kit/WiredSection';
import { WiredUsageInfoSection } from '../../kit/WiredUsageInfoSection';

export const MoveTowardsView: WiredElementView<MoveTowardsActionForm> = ({ form, setForm }) => (
    <>
        <WiredUsageInfoSection text="${wiredfurni.params.move_towards.usage_info}" />
        <WiredSection
            title="${wiredfurni.params.move_towards.distance}"
            collapsible
            defaultCollapsed
        >
            <WiredNamedNumberInput
                name="${wiredfurni.params.move_towards.tiles}"
                value={form.tiles}
                onChange={tiles => setForm({ tiles })}
                min={MOVE_TOWARDS_MIN_TILES}
                max={MOVE_TOWARDS_MAX_TILES}
            />
        </WiredSection>
    </>
);
