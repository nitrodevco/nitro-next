/**
 * The habbo pages viewer (`HabboPagesViewer`): `habbopedia_xml` showing the last page downloaded, in
 * the viewer's style sheet. A new page is drawn afresh, scrolled back to the top; the window keeps
 * its place.
 *
 * A link in a page goes to the in-client link router; a web address opens as a web page (inferred:
 * it is not one of the link trackers' patterns).
 */
import { openClientLink } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useIsWindowVisible, useWindowActions, useWindowParams } from '#base/context/system';
import { parseFlashStyleSheet, TemplateWindow, useTemplateFrame } from '#base/theme';
import { openWebPage } from '#base/utils';

/** The style sheet the viewer embeds, `habbopedia_css`. */
const HABBOPEDIA_STYLE_SHEET = parseFlashStyleSheet(`
h1 { font-weight: bold; font-size: 23px; color: #fc6204; }
h2 { font-weight: bold; font-size: 19px; color: #fc6204; }
h3 { font-weight: bold; font-size: 15px; color: #fc6204; }
p { font-size: 12px; }
a { font-weight: bold; color: #fc6204; text-decoration: underline; }
.bullet-item { margin-left: 7px; text-indent: -7px; }
.padding-top { font-size: 1px; leading: 10px; }
.padding-bottom { font-size: 1px; leading: 5px; }
`);

/** The frame's position in `habbopedia_xml`. */
const DEFAULT_POSITION = { x: 22, y: 40 };

export const HabboPagesView = () => {
    const isVisible = useIsWindowVisible('habbo_pages');

    return isVisible ? <HabboPagesWindow /> : null;
};

const HabboPagesWindow = () => {
    const { caption, html, download } = useWindowParams('habbo_pages');
    const { hideWindow } = useWindowActions();
    const { send } = useWebSocketContext();
    const frame = useTemplateFrame({ id: 'habbopedia', defaultPosition: DEFAULT_POSITION, onClose: () => hideWindow('habbo_pages') });
    const onLink = (link: string) => (/^https?:/i.test(link) ? openWebPage(link) : openClientLink(send, link));

    return (
        <TemplateWindow
            key={download}
            id="habbo-window-manager-com/habbopedia_xml"
            frame={frame}
            bindings={{
                '': { caption: caption ?? '' },
                content: { htmlText: html ?? '', styleSheet: HABBOPEDIA_STYLE_SHEET, onLink },
            }}
        />
    );
};
