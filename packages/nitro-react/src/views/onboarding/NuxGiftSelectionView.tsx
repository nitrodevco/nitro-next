/**
 * "Choose gift option" (`NuxGiftSelectionView`), put up by `NewUserExperienceGiftOffer`. Its close
 * is hidden: the window goes only once every step has a pick, and then every pick is sent.
 *
 * - A gift is named by its products, joined by `nux.gift.selection.separator`. A product's name is
 *   its text key when it has one, else its product data's name, else `product_<code>_name`.
 * - The thumbnail is under `image.library.url`.
 * - With more than one step the caption counts them ("Choose gift option 1/2").
 * - Each step builds the window again from its layout, so a step lays out its own gifts.
 */
import { INewUserExperienceGiftOfferGiftOption, INewUserExperienceGiftSelection } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { sendNuxGifts } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useOnboardingStore } from '#base/context/onboarding';
import { useConfigValue, useSystemStore, useTranslation } from '#base/context/system';
import { TemplateWindow, useTemplateFrame } from '#base/theme';

const TEMPLATE = 'habbo-toolbar-com/nux_gift_selection_xml';

/** For a hotel without `nux.gift.selection.separator`, which is `decodeURI`'d. */
const DEFAULT_SEPARATOR = ', ';

const decodeSeparator = (value: string) => {
    try {
        return decodeURI(value);
    } catch {
        return value;
    }
};

export const NuxGiftSelectionView = () => {
    const giftOffer = useOnboardingStore(x => x.giftOffer);

    if (!giftOffer?.length) return null;

    // A new offer builds the window again from its first step.
    return (
        <NuxGiftSelectionWindow
            key={offerKey(giftOffer)}
            steps={giftOffer}
        />
    );
};

let offerCount = 0;
const offerKeys = new WeakMap<object, string>();

const offerKey = (offer: object) => {
    let key = offerKeys.get(offer);

    if (!key) offerKeys.set(offer, (key = String(++offerCount)));

    return key;
};

const NuxGiftSelectionWindow = ({ steps }: { steps: INewUserExperienceGiftOfferGiftOption[] }) => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const productData = useSystemStore(x => x.productData);
    const imageLibraryUrl = useConfigValue<string>('image.library.url') ?? '';
    const frame = useTemplateFrame({ id: 'nux-gift-selection', centered: true, rememberPosition: false, resizeDirection: 'none', closeButtonVisible: false });
    const [ currentStep, setCurrentStep ] = useState(0);
    const [ selections, setSelections ] = useState<INewUserExperienceGiftSelection[]>([]);

    const step = steps[currentStep];

    if (!step) return null;

    const separator = decodeSeparator(t('nux.gift.selection.separator', DEFAULT_SEPARATOR));

    const productName = (productCode: string, localizationKey: string | undefined) => {
        if (localizationKey) return t(localizationKey, localizationKey);

        const name = productData[productCode]?.name;

        if (name) return name;

        const key = `product_${productCode}_name`;

        return t(key, key);
    };

    const select = (giftIndex: number) => {
        const picked = [ ...selections, { dayIndex: step.dayIndex, stepIndex: step.stepIndex, giftIndex } ];

        if (currentStep + 1 < steps.length) {
            setSelections(picked);
            setCurrentStep(currentStep + 1);

            return;
        }

        sendNuxGifts(send, picked);
    };

    return (
        <TemplateWindow
            key={currentStep}
            id={TEMPLATE}
            frame={frame}
            // The gifts side by side, however many.
            arrange={({ find }) => find('nux_gift_selection_list')?.arrangeListItems()}
            bindings={{
                '': steps.length > 1 ? { caption: `${t('nux.gift.selection.title')} ${currentStep + 1}/${steps.length}` } : {},
                nux_gift_selection_list: {
                    items: step.options.map((gift, index) => ({
                        key: `${currentStep}-${index}`,
                        from: 'nux_gift_option',
                        bindings: {
                            option_heading: { caption: gift.productOfferList.map(product => productName(product.productCode, product.localizationKey)).join(separator) },
                            ...(gift.thumbnailUrl ? { option_bitmap: { asset: imageLibraryUrl + gift.thumbnailUrl } } : {}),
                            option_button: { onPointerTap: () => select(index) },
                        },
                    })),
                },
            }}
        />
    );
};
