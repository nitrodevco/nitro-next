import { Icon } from '../../../Icon';
import { Scaler } from '../../../Scaler';
import { TabContent } from '../../../TabContent';
import { FILL } from '../templateRects';
import { TemplateFace } from './TemplateFace';
import { TemplateHeader } from './TemplateHeader';

const headerFace: TemplateFace = ({ binding, variant, tintColor, caption }) => (
    <TemplateHeader
        variant={variant}
        caption={caption}
        tintColor={tintColor}
        binding={binding}
    />
);

const tabContentFace: TemplateFace = ({ variant }) => (
    <TabContent
        variant={variant}
        // The layout places it: none of the theme's own margin or padding for a laid-out one.
        layout={{ ...FILL, marginTop: 0, padding: 0 }}
    />
);

const scalerFace: TemplateFace = ({ variant }) => (
    <Scaler
        variant={variant}
        layout={{ position: 'absolute', right: 0, bottom: 0 }}
    />
);

const iconFace: TemplateFace = ({ variant, tintColor }) => (
    <Icon
        variant={variant ?? '0'}
        tintColor={tintColor}
        layout={{ position: 'absolute', left: 0, top: 0 }}
    />
);

/** The windows that are only their skin, at their rect or their skin's own size. */
export const SKIN_FACES: Readonly<Record<string, TemplateFace>> = {
    header: headerFace,
    tab_content: tabContentFace,
    scaler: scalerFace,
    icon: iconFace,
};
