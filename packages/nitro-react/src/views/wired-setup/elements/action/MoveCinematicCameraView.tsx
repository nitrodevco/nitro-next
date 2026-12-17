/** `UnknownDefaultActionType_59ec5c.buildInputs` (build 140, "move the camera") - the easing and the duration. */
import { CAMERA_EASINGS, CAMERA_MOVE_DURATION, type MoveCinematicCameraActionForm, type WiredElementView } from '#base/wired';

import { WiredDropdown } from '../../kit/WiredDropdown';
import { WiredNamedNumberInput } from '../../kit/WiredNamedNumberInput';
import { WiredSection } from '../../kit/WiredSection';
import { WiredSimpleList } from '../../kit/WiredSimpleList';

const EASING_OPTIONS = CAMERA_EASINGS.map(id => ({ id, label: `\${wiredfurni.params.cinematic.easing.${id}}` }));

export const MoveCinematicCameraView: WiredElementView<MoveCinematicCameraActionForm> = ({ form, setForm }) => (
    <WiredSection title="${wiredfurni.params.cinematic.movement}">
        <WiredSimpleList>
            <WiredDropdown
                options={EASING_OPTIONS}
                selected={form.easing}
                onSelect={easing => setForm({ easing })}
                caption="${wiredfurni.params.cinematic.movement}"
            />
            <WiredNamedNumberInput
                name="${wiredfurni.params.cinematic.duration}"
                value={form.duration}
                onChange={duration => setForm({ duration })}
                {...CAMERA_MOVE_DURATION}
            />
        </WiredSimpleList>
    </WiredSection>
);
