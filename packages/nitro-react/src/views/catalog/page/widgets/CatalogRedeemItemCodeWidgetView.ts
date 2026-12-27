import { useState } from 'react';

import { redeemVoucher } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useTranslation, useWindowActions } from '#base/context/system';

import { useCatalogWidgetView } from '../catalogWidgetView';

/**
 * The voucher box of the front page (`RedeemItemCodeCatalogWidget`). The button or Enter redeems the
 * code and empties the input; an empty one gets an alert instead. The server's answer is an alert
 * too (`registerCatalogVoucherHandlers`).
 */
export const CatalogRedeemItemCodeWidgetView = () => {
    const [ voucherCode, setVoucherCode ] = useState('');
    const { send } = useWebSocketContext();
    const { showAlert } = useWindowActions();
    const t = useTranslation();

    const redeem = () => {
        if (voucherCode.length > 0) {
            redeemVoucher(send, voucherCode);
            setVoucherCode('');
        } else {
            showAlert(t('catalog.voucher.empty.title'), t('catalog.voucher.empty.desc'));
        }
    };

    useCatalogWidgetView({
        bindings: {
            voucher_code: {
                caption: voucherCode,
                onChange: setVoucherCode,
                onKeyDown: (key) => {
                    if (key === 'Enter') redeem();
                },
            },
            redeem: { onPointerTap: redeem },
        },
    });

    return null;
};
