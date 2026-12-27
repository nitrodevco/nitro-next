/**
 * The toolbar's sound settings window (`SoundSettingsView`): the volumes of the client's own sounds,
 * furni, Trax and wired samples.
 *
 * The sliders and buttons only preview a volume. All are stored when the window goes away, however
 * it closes. The colour of a row's two icons is the only thing marking a muted row.
 *
 * The layout's `graphics_settings` block, which Flash shows only under the desktop host, is never
 * shown here.
 */
import { FederatedPointerEvent } from 'pixi.js';
import { useEffect, useState } from 'react';

import { previewSoundVolumes, saveSoundVolumes } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useUserStore } from '#base/context/user';
import { SLIDER_KNOB_BINDING, useSliderKnobDrag } from '#base/hooks';
import { LayoutImage, TemplateBindings, TemplateWindows, useLatest } from '#base/theme';

import { ToolbarSettingsWindow } from './ToolbarSettingsWindow';

/** The knob's travel: the width of `slider_movement_area` less that of `slider_button`. */
const REFERENCE_WIDTH = 144 - 12;

const ROWS = [ 'ui_volume_container', 'furni_volume_container', 'trax_volume_container', 'wired_volume_container' ] as const;

type Row = typeof ROWS[number];

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

const knobPosition = (volume: number): number => Math.trunc(REFERENCE_WIDTH * clamp01(volume));

const icon = (name: string) => LayoutImage(`habbo-window-manager-com/toolbar_memenu_settings_${name}.png`);

export const ToolbarSoundSettingsView = ({ onClose }: { onClose: () => void }) => {
    const { send } = useWebSocketContext();
    const uiVolume = useUserStore(x => x.uiVolume);
    const furniVolume = useUserStore(x => x.furniVolume);
    const traxVolume = useUserStore(x => x.traxVolume);
    const wiredVolume = useUserStore(x => x.wiredVolume);
    // A dragged knob follows the pointer, otherwise the volume. It is not snapped when let go; only
    // a volume set from elsewhere moves it, as in Flash.
    const [ dragged, setDragged ] = useState<{ row: Row; x: number } | null>(null);
    const knobDrag = useSliderKnobDrag();

    const volumes: Record<Row, number> = { ui_volume_container: uiVolume, furni_volume_container: furniVolume, trax_volume_container: traxVolume, wired_volume_container: wiredVolume };

    /** A preview only, never a store. */
    const preview = (row: Row, volume: number) => {
        const next = { ...volumes, [row]: volume };

        previewSoundVolumes(next.ui_volume_container, next.furni_volume_container, next.trax_volume_container, next.wired_volume_container);
    };

    const previewRef = useLatest(preview);

    // The volumes are stored however the window goes away.
    useEffect(() => () => {
        knobDrag.stop();
        saveSoundVolumes(send);
    }, [ send ]);

    const knobX = (row: Row) => ((dragged?.row === row) ? dragged.x : knobPosition(volumes[row]));

    // The press is left to bubble: the window's box reads it to take the top of the window stack.
    const startDrag = (row: Row, event: FederatedPointerEvent) => {
        knobDrag.start(event, knobX(row), REFERENCE_WIDTH, {
            onMove: (dragX) => {
                const x = Math.round(dragX);

                setDragged({ row, x });
                previewRef.current(row, x / REFERENCE_WIDTH);
            },
            onEnd: () => setDragged(null),
        });
    };

    const setFromButton = (row: Row, volume: number) => {
        knobDrag.stop();
        setDragged(null);
        preview(row, volume);
    };

    const bindings: TemplateBindings = { back_btn: { onPointerTap: onClose } };

    for (const row of ROWS) {
        const muted = volumes[row] === 0;

        bindings[`${row}/sounds_off`] = { onPointerTap: () => setFromButton(row, 0) };
        bindings[`${row}/sounds_on`] = { onPointerTap: () => setFromButton(row, 1) };
        bindings[`${row}/sounds_off_icon`] = { asset: icon(muted ? 'sounds_off_color' : 'sounds_off_white') };
        bindings[`${row}/sounds_on_icon`] = { asset: icon(muted ? 'sounds_on_white' : 'sounds_on_color') };
        bindings[`${row}/slider_button`] = { ...SLIDER_KNOB_BINDING, onPointerDown: event => startDrag(row, event) };
    }

    const arrange = ({ find }: TemplateWindows) => {
        for (const row of ROWS) find(`${row}/slider_button`)?.setX(knobX(row));
    };

    return (
        <ToolbarSettingsWindow
            windowId="toolbar_sound_settings"
            templateId="habbo-toolbar-com/me_menu_sound_settings_xml"
            bindings={bindings}
            arrange={arrange}
        />
    );
};
