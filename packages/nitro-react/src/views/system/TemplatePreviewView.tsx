import { useConfigValue } from '#base/context/system';
import { Box, TemplateWindow } from '#base/theme';

/**
 * A development aid: draws the window template that `ui.templates.preview` names
 * (`<library>/<asset>`) as its XML stands, at the top left of the desktop, to check its layout
 * against the client's. Nothing is drawn while the key is unset.
 */
export const TemplatePreviewView = () => {
    const id = useConfigValue<string>('ui.templates.preview');

    if (!id) return null;

    return (
        <Box layout={{ position: 'absolute', left: 40, top: 40 }}>
            <TemplateWindow id={id} />
        </Box>
    );
};
