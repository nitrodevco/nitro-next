// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket, Short } from '@nitrodevco/nitro-api';

import { IWiredUi, WIRED_UI_CONFIRMATION, WIRED_UI_CUTSCENE, WIRED_UI_KEYBOARD, WIRED_UI_NOTIFICATION, WIRED_UI_WARNING } from '../../incoming/Userdefinedroomevents/Data/WiredUiParser';

/**
 * Build 140's `UnknownClass_fcc2fb` (body `UnknownClass_ece851.getMessageArray`): saves a wired UI
 * furni's contents, answered by `WiredUiSaveResultMessage`. The header is the port's own (7772).
 */
export type SaveWiredUiComposerType = {
    ui: IWiredUi;
};

export class SaveWiredUiComposer implements IOutgoingPacket<SaveWiredUiComposerType> {
    public constructor(private params: SaveWiredUiComposerType) { }

    public compose(): (number | string | boolean | Short)[] {
        const { ui } = this.params;
        const data: (number | string | boolean | Short)[] = [ ui.furniId, new Short(ui.type), ui.uniqueGroupOverrideId, ui.title ];

        switch (ui.type) {
            case WIRED_UI_NOTIFICATION:
                data.push(ui.body, ui.primaryButtonLabel);
                break;
            case WIRED_UI_WARNING:
                data.push(ui.body, ui.primaryButtonLabel, ui.showSecondaryButton);

                if (ui.showSecondaryButton) data.push(ui.secondaryButtonLabel);
                break;
            case WIRED_UI_CONFIRMATION:
                data.push(ui.body, ui.primaryButtonLabel, ui.secondaryButtonLabel);
                break;
            case WIRED_UI_KEYBOARD:
                data.push(ui.keys.length, ...ui.keys, ui.bindWasdToArrows, ui.repeatTriggerWhenPressed);
                break;
            case WIRED_UI_CUTSCENE:
                data.push(ui.uiId, ui.options.length);

                for (const option of ui.options) data.push(option.id, option.text);
                break;
        }

        return data;
    }
}
