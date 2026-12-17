/**
 * `UnknownDefaultActionType_9620d3.buildInputs` (build 140, "take control of the camera") - what the
 * affected users may still do, then the zoom it starts with. "Keep room speech visible" has the chat
 * bar under it, which goes off with it.
 */
import { CAMERA_ZOOM, CAMERA_ZOOM_DURATION, type ControlCinematicCameraActionForm, type WiredElementView } from '#base/wired';

import { WiredCheckboxGroup, type WiredCheckboxGroupOption } from '../../kit/WiredCheckboxGroup';
import { WiredCheckboxOption } from '../../kit/WiredCheckboxOption';
import { WiredNamedNumberInput } from '../../kit/WiredNamedNumberInput';
import { WiredSection } from '../../kit/WiredSection';
import { WiredSimpleList } from '../../kit/WiredSimpleList';
import { useWiredStyle } from '../../kit/WiredStyleContext';
import { WiredText } from '../../kit/WiredText';

export const ControlCinematicCameraView: WiredElementView<ControlCinematicCameraActionForm> = ({ form, setForm }) => {
    const { softTextColor } = useWiredStyle();

    // In the dialog's order, each with the patch its box makes.
    const permissions: { option: WiredCheckboxGroupOption; patch: (selected: boolean) => Partial<ControlCinematicCameraActionForm> }[] = [
        {
            option: {
                label: '${wiredfurni.params.cinematic.allow_skip}',
                selected: form.skip,
                extraUnder: (
                    <WiredText
                        text="${wiredfurni.params.cinematic.allow_skip.info}"
                        color={softTextColor}
                    />
                ),
            },
            patch: skip => ({ skip }),
        },
        { option: { label: '${wiredfurni.params.cinematic.allow_walking}', selected: form.walking }, patch: walking => ({ walking }) },
        {
            option: {
                label: '${wiredfurni.params.cinematic.keep_room_speech_visible}',
                selected: form.roomSpeech,
                extraUnder: (
                    <WiredCheckboxOption
                        label="${wiredfurni.params.cinematic.allow_chat}"
                        selected={form.chat}
                        onToggle={chat => setForm({ chat })}
                    />
                ),
            },
            patch: roomSpeech => (roomSpeech ? { roomSpeech } : { roomSpeech, chat: false }),
        },
        { option: { label: '${wiredfurni.params.cinematic.allow_zoom}', selected: form.zooming }, patch: zooming => ({ zooming }) },
        { option: { label: '${wiredfurni.params.cinematic.allow_clicking_users}', selected: form.clickingUsers }, patch: clickingUsers => ({ clickingUsers }) },
        { option: { label: '${wiredfurni.params.cinematic.allow_clicking_furni}', selected: form.clickingFurni }, patch: clickingFurni => ({ clickingFurni }) },
        { option: { label: '${wiredfurni.params.cinematic.allow_furniture_interaction}', selected: form.furnitureInteraction }, patch: furnitureInteraction => ({ furnitureInteraction }) },
    ];

    return (
        <>
            <WiredSection title="${wiredfurni.params.cinematic.permissions}">
                <WiredCheckboxGroup
                    options={permissions.map(({ option }) => option)}
                    onToggle={(index, selected) => setForm(permissions[index].patch(selected))}
                />
            </WiredSection>
            <WiredSection title="${wiredfurni.params.cinematic.camera}">
                <WiredSimpleList>
                    <WiredNamedNumberInput
                        name="${wiredfurni.params.cinematic.initial_zoom}"
                        value={form.zoom}
                        onChange={zoom => setForm({ zoom })}
                        {...CAMERA_ZOOM}
                    />
                    <WiredNamedNumberInput
                        name="${wiredfurni.params.cinematic.zoom_duration}"
                        value={form.zoomDuration}
                        onChange={zoomDuration => setForm({ zoomDuration })}
                        {...CAMERA_ZOOM_DURATION}
                    />
                </WiredSimpleList>
            </WiredSection>
        </>
    );
};
