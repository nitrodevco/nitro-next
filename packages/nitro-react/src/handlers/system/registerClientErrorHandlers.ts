/**
 * Not Flash's: the client errors plugin's `clienterrors` extension. Its report
 * (`TurboClientErrorReportComposer`) is the plugin's packet, so it is claimed by name and takes the
 * header the server lists (`pluginPackets`); `clientErrorReporter` decides what is reported.
 */
import { TurboClientErrorReportComposer } from '@nitrodevco/nitro-packets';

import { claimPluginComposer } from '#base/client-modules/pluginPackets';
import { TURBO_CLIENT_ERRORS_REPORT_PACKET } from '#base/context/client-errors';

export const registerClientErrorHandlers = () => {
    const unclaim = claimPluginComposer(TURBO_CLIENT_ERRORS_REPORT_PACKET, TurboClientErrorReportComposer);

    return () => unclaim?.();
};
