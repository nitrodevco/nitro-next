// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** `IWiredUi.type` (`UnknownClass_ece851`); build 140 has no window for any other. */
export const WIRED_UI_NOTIFICATION = 0;
export const WIRED_UI_WARNING = 1;
export const WIRED_UI_CONFIRMATION = 2;
export const WIRED_UI_KEYBOARD = 3;
export const WIRED_UI_CUTSCENE = 5;

/** Build 140's `UnknownClass_18f45e`: a choice of the cutscene window. */
export interface IWiredUiOption {
    /** What the room's wired know the choice by; empty goes by its number, from 1. */
    id: string;
    text: string;
}

/** Build 140's `UnknownClass_ece851`: a window a wired opens, both to show it and to edit it. */
export interface IWiredUi {
    furniId: number;
    /** One of `WIRED_UI_*`. */
    type: number;
    uniqueGroupOverrideId: string;
    title: string;
    /** Notification, warning and confirmation. */
    body: string;
    primaryButtonLabel: string;
    /** Always for a confirmation, as its owner chose for a warning, never for a notification. */
    showSecondaryButton: boolean;
    secondaryButtonLabel: string;
    /** Keyboard: the key codes it has. */
    keys: number[];
    bindWasdToArrows: boolean;
    repeatTriggerWhenPressed: boolean;
    /** Cutscene. */
    uiId: string;
    options: IWiredUiOption[];
}

export const createWiredUi = (furniId: number, type: number): IWiredUi => ({
    furniId,
    type,
    uniqueGroupOverrideId: '',
    title: '',
    body: '',
    primaryButtonLabel: '',
    showSecondaryButton: false,
    secondaryButtonLabel: '',
    keys: [ 37, 38, 39, 40, 32 ],
    bindWasdToArrows: true,
    repeatTriggerWhenPressed: true,
    uiId: '',
    options: [],
});

export const WiredUiParser = (wrapper: IMessageDataWrapper): IWiredUi => {
    const ui = createWiredUi(wrapper.readInt(), wrapper.readShort());

    ui.uniqueGroupOverrideId = wrapper.readString();
    ui.title = wrapper.readString();

    switch (ui.type) {
        case WIRED_UI_NOTIFICATION:
        case WIRED_UI_WARNING:
        case WIRED_UI_CONFIRMATION:
            ui.body = wrapper.readString();
            ui.primaryButtonLabel = wrapper.readString();
            ui.showSecondaryButton = (ui.type === WIRED_UI_CONFIRMATION) || ((ui.type === WIRED_UI_WARNING) && wrapper.readBoolean());

            if (ui.showSecondaryButton) ui.secondaryButtonLabel = wrapper.readString();
            break;
        case WIRED_UI_KEYBOARD: {
            ui.keys = [];

            let count = wrapper.readInt();

            while (count > 0) {
                ui.keys.push(wrapper.readInt());

                count--;
            }

            ui.bindWasdToArrows = wrapper.readBoolean();
            ui.repeatTriggerWhenPressed = wrapper.readBoolean();
            break;
        }
        case WIRED_UI_CUTSCENE: {
            ui.uiId = wrapper.readString();

            let count = wrapper.readInt();

            while (count > 0) {
                ui.options.push({ id: wrapper.readString(), text: wrapper.readString() });

                count--;
            }

            break;
        }
    }

    return ui;
};
