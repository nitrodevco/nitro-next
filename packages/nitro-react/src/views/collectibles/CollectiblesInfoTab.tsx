/**
 * The collectibles hub's info tab.
 *
 * Flash's link style (underlined `#006de0`) is drawn by wrapping each `<a>`'s text, as the port's
 * markup has no style sheet.
 */
import { openCollectiblesHtmlLink } from '#base/commands';
import { useInterpolate } from '#base/context/system';

import { CollectiblesTabWindow } from './CollectiblesTabWindow';

/** The colour of the links. */
const LINK_COLOR = '#006de0';

/** Puts each link's text in the link style, keeping the link. */
const styleLinks = (html: string): string => html.replace(/(<a\b[^>]*>)(.*?)(<\/a>)/gi, `$1<font color="${LINK_COLOR}"><u>$2</u></font>$3`);

export const CollectiblesInfoTab = () => {
    // The captions are `${...}` keys, kept as they are when there is no text.
    const interpolate = useInterpolate();

    return (
        <CollectiblesTabWindow
            container="infoContainer"
            bindings={{
                info_desc: { htmlText: styleLinks(interpolate('${collectibles.info.description}')), onLink: openCollectiblesHtmlLink },
                transfer_desc: { htmlText: styleLinks(interpolate('${collectibles.info.trading}')), onLink: openCollectiblesHtmlLink },
            }}
        />
    );
};
