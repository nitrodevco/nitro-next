/**
 * Build 140's smaller camera boxes: `UnknownDefaultActionType_a131c1.buildInputs` (give the camera
 * back), `UnknownDefaultActionType_303763.buildInputs` (shake it) and
 * `UnknownDefaultActionType_350696.buildInputs` (zoom it).
 */
import { CAMERA_SHAKE_DURATION, CAMERA_SHAKE_STRENGTH, CAMERA_ZOOM, CAMERA_ZOOM_DURATION, type ShakeCinematicCameraActionForm, type StopCinematicCameraActionForm, type WiredElementView, type ZoomCinematicCameraActionForm } from '#base/wired';

import { WiredCheckboxOption } from '../../kit/WiredCheckboxOption';
import { WiredNamedNumberInput } from '../../kit/WiredNamedNumberInput';
import { WiredSection } from '../../kit/WiredSection';
import { WiredSimpleList } from '../../kit/WiredSimpleList';

export const StopCinematicCameraView: WiredElementView<StopCinematicCameraActionForm> = ({ form, setForm }) => (
    <WiredSection title="${wiredfurni.params.cinematic.camera}">
        <WiredSimpleList>
            <WiredNamedNumberInput
                name="${wiredfurni.params.cinematic.zoom_back_duration}"
                value={form.duration}
                onChange={duration => setForm({ duration })}
                {...CAMERA_ZOOM_DURATION}
            />
            <WiredCheckboxOption
                label="${wiredfurni.params.cinematic.stop_effects}"
                selected={form.stopEffects}
                onToggle={stopEffects => setForm({ stopEffects })}
            />
        </WiredSimpleList>
    </WiredSection>
);

export const ShakeCinematicCameraView: WiredElementView<ShakeCinematicCameraActionForm> = ({ form, setForm }) => (
    <WiredSection title="${wiredfurni.params.cinematic.shake}">
        <WiredSimpleList>
            <WiredNamedNumberInput
                name="${wiredfurni.params.cinematic.duration}"
                value={form.duration}
                onChange={duration => setForm({ duration })}
                {...CAMERA_SHAKE_DURATION}
            />
            <WiredNamedNumberInput
                name="${wiredfurni.params.cinematic.shake_strength}"
                value={form.strength}
                onChange={strength => setForm({ strength })}
                {...CAMERA_SHAKE_STRENGTH}
            />
        </WiredSimpleList>
    </WiredSection>
);

export const ZoomCinematicCameraView: WiredElementView<ZoomCinematicCameraActionForm> = ({ form, setForm }) => (
    <WiredSection title="${wiredfurni.params.cinematic.camera}">
        <WiredSimpleList>
            <WiredNamedNumberInput
                name="${wiredfurni.params.cinematic.duration}"
                value={form.duration}
                onChange={duration => setForm({ duration })}
                {...CAMERA_ZOOM_DURATION}
            />
            <WiredNamedNumberInput
                name="${wiredfurni.params.cinematic.zoom}"
                value={form.zoom}
                onChange={zoom => setForm({ zoom })}
                {...CAMERA_ZOOM}
            />
        </WiredSimpleList>
    </WiredSection>
);
