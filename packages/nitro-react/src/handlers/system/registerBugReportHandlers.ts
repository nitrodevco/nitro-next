/**
 * Not Flash's: the bug report plugin's `bugreport` extension. The server asks for a capture after
 * the user's own `:bugreport` (`TurboBugReportRequestMessage`); the client answers with what it
 * kept (`takeBugReportCapture`). A server that never accepted the extension never asks. Both are
 * the plugin's packets, so they are claimed by name and take the headers the server lists
 * (`pluginPackets`).
 */
import { TurboBugReportCaptureComposer, TurboBugReportRequestMessage } from '@nitrodevco/nitro-packets';

import { claimPluginComposer, claimPluginParser, sendPluginPacket } from '#base/client-modules/pluginPackets';
import { takeBugReportCapture, TURBO_BUG_REPORT_CAPTURE_PACKET, TURBO_BUG_REPORT_REQUEST_PACKET } from '#base/context/bug-report';

export const registerBugReportHandlers = () => {
    const unclaimComposer = claimPluginComposer(TURBO_BUG_REPORT_CAPTURE_PACKET, TurboBugReportCaptureComposer);
    const unclaimParser = claimPluginParser(TURBO_BUG_REPORT_REQUEST_PACKET, TurboBugReportRequestMessage, (data) => {
        void takeBugReportCapture(data.screenshot).then(({ capture, screenshot }) => sendPluginPacket(TURBO_BUG_REPORT_CAPTURE_PACKET, new TurboBugReportCaptureComposer({ reportId: data.reportId, capture, screenshot })));
    });

    return () => {
        unclaimParser?.();
        unclaimComposer?.();
    };
};
