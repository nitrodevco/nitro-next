/**
 * The camera's viewfinder (`CameraViewFinder`, `camera_interface_xml`). While it is up, the room
 * under the image is drawn into it on the GPU every frame, and only the shutter reads the picture
 * back. As in Flash it is every frame: the 100 in its `registerUpdateReceiver` is a priority, not a
 * period.
 *
 * Five slots hold the photos for the session, each with the room's render data under the image,
 * which the photo lab sends. It hides when the room is zoomed.
 */
import { GetRenderer } from '@nitrodevco/nitro-renderer';
import { useEffect, useState } from 'react';

import { editPhoto, isRoomUnfit, openClientLink, requestAchievements, requestCameraConfiguration } from '#base/commands';
import { useRoomViewfinder } from '#base/components';
import { CameraPhoto } from '#base/context/camera';
import { useWebSocketContext } from '#base/context/communication';
import { useRoom } from '#base/context/room';
import { useIsWindowVisible, useTranslation, useWindowActions } from '#base/context/system';
import { PerkCodes, useOwnPerkAllowed } from '#base/context/user';
import { GetSoundManager, HabboSoundTypesEnum } from '#base/sound';
import { GetDesktopSize, Region, TemplateBindings, TemplateWindow, TemplateWindows, useWindowActivation } from '#base/theme';

import { CAMERA_IMAGE_SIZE, cameraAsset } from './cameraEffects';
import { CanvasPicture } from './CanvasPicture';

const TEMPLATE = 'habbo-room-ui-com/camera_interface_xml';

const NUMBER_OF_SLOTS = 5;
/** How often a preview, which draws no room, checks for a zoomed room (`onRoomZoomed`). */
const UNFIT_CHECK_MS = 100;
/** The shutter's white flash, in milliseconds. */
const FLASH_MS = 350;
/** A slot is 58 x 58, its picture drawn at (width - 2) / `CAMERA_IMAGE_SIZE`. */
const SLOT_SIZE = 58;
/** An empty slot's grey. */
const EMPTY_SLOT_COLOR = '#d2d2d2';
/** The window without `slot_container` (the layout's `custom_frame` height), and with it. */
const HEIGHT_WITHOUT_SLOTS = 462;
const WINDOW_WIDTH = 340;
const WINDOW_FULL_HEIGHT = 536;

interface Slot {
    image: HTMLCanvasElement;
    empty: boolean;
    render?: CameraPhoto['render'];
}

const newCanvas = (color?: string) => {
    const canvas = document.createElement('canvas');

    canvas.width = CAMERA_IMAGE_SIZE;
    canvas.height = CAMERA_IMAGE_SIZE;

    if (color) {
        const context = canvas.getContext('2d');

        if (context) {
            context.fillStyle = color;
            context.fillRect(0, 0, CAMERA_IMAGE_SIZE, CAMERA_IMAGE_SIZE);
        }
    }

    return canvas;
};

const copyCanvas = (source: HTMLCanvasElement) => {
    const canvas = newCanvas();

    canvas.getContext('2d')?.drawImage(source, 0, 0);

    return canvas;
};

/** The pictures survive the window closing, as in Flash. */
let slots: Slot[] = Array.from({ length: NUMBER_OF_SLOTS }, () => ({ image: newCanvas(EMPTY_SLOT_COLOR), empty: true }));
let fullAlertShown = false;
/** The flash's start, read when the shutter goes. */
const now = () => performance.now();

/** Whether this session has asked for the camera's prices. */
let configurationRequested = false;

export const CameraView = () => {
    const visible = useIsWindowVisible('camera');
    const { hideWindow, showAlert } = useWindowActions();
    const getLocalizationValue = useTranslation();
    const { zIndex, onPointerDown } = useWindowActivation('camera');
    // Centred as its layout's 340 x 536, whether or not `slot_container` shows.
    const desktop = GetDesktopSize();
    const position = { x: Math.max(0, Math.floor((desktop.width - WINDOW_WIDTH) / 2)), y: Math.max(0, Math.floor((desktop.height - WINDOW_FULL_HEIGHT) / 2)) };
    const [ active, setActive ] = useState(0);
    const [ preview, setPreview ] = useState(false);
    const [ slotsShown, setSlotsShown ] = useState(false);
    const [ shutter, setShutter ] = useState<'normal' | 'hi' | 'down'>('normal');
    const [ flashStart, setFlashStart ] = useState(0);
    const [ flashAlpha, setFlashAlpha ] = useState(0);
    const room = useRoom();
    const { send } = useWebSocketContext();
    const cameraAllowed = useOwnPerkAllowed(PerkCodes.Camera);

    // One request per session, not one per room: Flash builds the widget in the first room and
    // reuses it after that.
    useEffect(() => {
        if (!room || !cameraAllowed || configurationRequested) return;

        configurationRequested = true;
        requestCameraConfiguration(send);
    }, [ room, cameraAllowed, send ]);

    // Asked with or without the perk: the photo lab reads the camera achievement's level.
    useEffect(() => {
        if (room) requestAchievements(send);
    }, [ room, send ]);

    // Every frame while shown and not in preview mode: the room under the image.
    const { texture, viewfinder, collect } = useRoomViewfinder(CAMERA_IMAGE_SIZE, CAMERA_IMAGE_SIZE, visible && !preview, () => hideWindow('camera'));

    // The white fading out.
    useEffect(() => {
        if (!flashStart) return;

        const timer = setInterval(() => {
            const elapsed = performance.now() - flashStart;

            if (elapsed > FLASH_MS) {
                setFlashStart(0);
                setFlashAlpha(0);

                return;
            }

            setFlashAlpha((FLASH_MS - elapsed) / FLASH_MS);
        }, 16);

        return () => clearInterval(timer);
    }, [ flashStart ]);

    // A zoomed room hides it.
    useEffect(() => {
        if (!visible) return;

        const timer = setInterval(() => {
            if (isRoomUnfit()) hideWindow('camera');
        }, UNFIT_CHECK_MS);

        return () => clearInterval(timer);
    }, [ visible, hideWindow ]);

    // It comes up again in the live view.
    if (!visible && preview) setPreview(false);

    if (!visible) return null;

    const nextEmpty = () => slots.findIndex(slot => slot.empty);

    const addToCurrentSlot = (image: HTMLCanvasElement, render: Slot['render']) => {
        slots = slots.map((slot, index) => ((index === active) ? { image, empty: false, render } : slot));

        const next = nextEmpty();

        if (next >= 0) {
            setActive(next);
        } else if (!fullAlertShown) {
            showAlert(getLocalizationValue('camera.full.header'), getLocalizationValue('camera.full.body'));
            fullAlertShown = true;
        }
    };

    const clearCurrentSlot = () => {
        slots = slots.map((slot, index) => ((index === active) ? { image: newCanvas(EMPTY_SLOT_COLOR), empty: true } : slot));
        setPreview(false);
    };

    const onShutter = () => {
        if (preview) {
            setPreview(false);

            return;
        }

        GetSoundManager().playSound(HabboSoundTypesEnum.CAMERA_SHUTTER);
        addToCurrentSlot(shoot(), collect()?.render);
        setFlashStart(now());
        setSlotsShown(true);
    };

    /** The viewfinder's picture, read back once for the slot. */
    const shoot = () => {
        const canvas = newCanvas();

        canvas.getContext('2d')?.drawImage(GetRenderer().extract.canvas({ target: texture }) as HTMLCanvasElement, 0, 0);

        return canvas;
    };

    const onEditor = () => {
        const slot = slots[active];

        hideWindow('camera');
        editPhoto({ image: copyCanvas(slot.image), render: slot.render });
    };

    const onSlot = (index: number) => {
        if (slots[index].empty) {
            setActive(index);
            setPreview(false);

            return;
        }

        setPreview(true);
        setActive(index);
    };

    const onSlotArrow = (index: number) => {
        setActive(index);
        setPreview(false);
    };

    const releaseAsset = (shutter === 'down') ? 'camera_camera_btn_down' : (shutter === 'hi') ? 'camera_cam_btn_hi' : 'camera_camera_btn';

    const bindings: TemplateBindings = {
        // A press anywhere on the window brings it to the front.
        bgBorder: { onPointerDown },
        image: {
            children: preview
                ? (
                        <CanvasPicture
                            canvas={slots[active].image}
                            size={CAMERA_IMAGE_SIZE}
                        />
                    )
                : (
                        <pixiSprite
                            ref={viewfinder}
                            texture={texture}
                            eventMode="none"
                            layout={false}
                        />
                    ),
        },
        flash: {
            visible: flashStart > 0,
            children: (
                <Region
                    backgroundColor="#ffffff"
                    alpha={flashAlpha}
                    layout={{ position: 'absolute', left: 0, top: 0, width: CAMERA_IMAGE_SIZE, height: CAMERA_IMAGE_SIZE }}
                />
            ),
        },
        header_button_close: { onPointerTap: () => hideWindow('camera') },
        header_button_help: { onPointerTap: () => openClientLink(send, 'habbopages/camera') },
        slot_container: { visible: slotsShown },
        camera_crosshair: { visible: !preview },
        delete_photo_button: { visible: preview, onPointerTap: clearCurrentSlot },
        button_editor: { visible: preview, onPointerTap: onEditor },
        buyButtonBg: { visible: preview },
        photo_date: { visible: false },
        photo_roomname: { visible: false },
        release_bitmap: { asset: cameraAsset(releaseAsset) },
        button_release: {
            onPointerOver: () => setShutter('hi'),
            onPointerOut: () => setShutter('normal'),
            onPointerDown: () => setShutter('down'),
            onPointerUp: () => setShutter('hi'),
            onPointerTap: onShutter,
        },
    };

    for (let index = 0; index < NUMBER_OF_SLOTS; index++) {
        bindings[`cameraButton_${index}`] = { onPointerTap: () => onSlot(index) };
        bindings[`cameraSlot_${index}`] = {
            children: (
                <CanvasPicture
                    canvas={slots[index].image}
                    size={SLOT_SIZE - 2}
                    offset={1}
                />
            ),
        };
        bindings[`chooseSlotButton_${index}`] = { onPointerTap: () => onSlotArrow(index) };
        bindings[`slotImage_${index}`] = { asset: cameraAsset((index === active) ? 'camera_arrow_green' : 'camera_arrow_gray') };
    }

    const arrange = ({ find }: TemplateWindows) => {
        const border = find('photo_border');
        const remove = find('delete_photo_button');

        if (!border) return;

        const button = find(`cameraButton_${active}`);
        const x = ((button?.x ?? 0) - 1) + (button?.parent?.x ?? 0);
        const y = ((button?.y ?? 0) - 3) + (button?.parent?.y ?? 0);

        border.setX(x);
        border.setY(y);

        if (remove) {
            remove.setY(y);
            remove.setX((x + border.width) - remove.width);
        }
    };

    const height = slotsShown ? undefined : HEIGHT_WITHOUT_SLOTS;

    return (
        // Only its place on the desktop, with nothing to hit: the window drags away from this box,
        // and a hit box here cut every part dragged out of it off from the pointer (the shutter's
        // clicks went to the room).
        <Region
            pointerTransparent
            zIndex={zIndex}
            layout={{ position: 'absolute', left: position.x, top: position.y, width: WINDOW_WIDTH, height: height ?? WINDOW_FULL_HEIGHT }}
        >
            <TemplateWindow
                id={TEMPLATE}
                height={height}
                bindings={bindings}
                arrange={arrange}
            />
        </Region>
    );
};
