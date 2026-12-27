/**
 * The variables web API add-on's key requests: the server generates the key for the box being edited
 * and answers with `WiredWebApiKeyResultMessage`, which `registerWiredWebApiKeyHandlers` writes into
 * the box's form.
 */
import { WiredGenerateWebApiKeyComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { wiredStore } from '#base/context/wired';

export const generateWiredWebApiKey = (send: Send, isReadKey: boolean) => {
    const { setup } = wiredStore.getState();

    if (!setup) return;

    send(new WiredGenerateWebApiKeyComposer({ wiredId: setup.triggerable.id, isReadKey }));
};
