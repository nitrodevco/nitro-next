/** The arrow button that folds a section, or whatever else a header folds. */
import { LayoutImage, Region, ThemeImage } from '#base/theme';

import { useWiredDisabled, wiredDisabledAlpha } from './useWiredDisabled';
import { useWiredStyle } from './WiredStyleContext';

export interface WiredCollapseExpandButtonProps {
    /** The up arrow shows. */
    expanded: boolean;
    /** Called with the state after the click. */
    onToggle: (expanded: boolean) => void;
    disabled?: boolean;
}

export const WiredCollapseExpandButton = ({ expanded, onToggle, disabled = false }: WiredCollapseExpandButtonProps) => {
    const { expandCollapse } = useWiredStyle().templates;
    const isDisabled = useWiredDisabled(disabled);

    return (
        <Region
            cursor="pointer"
            disabled={isDisabled}
            onPointerTap={() => onToggle(!expanded)}
            backgroundColor={expandCollapse.backgroundColor ?? undefined}
            layout={{ position: 'relative', width: expandCollapse.width, height: expandCollapse.height, marginTop: expandCollapse.offsetY, flexShrink: 0 }}
        >
            <ThemeImage
                src={LayoutImage(`habbo-window-manager-com/${expanded ? expandCollapse.upAsset : expandCollapse.downAsset}.png`)}
                bitmap={{ stretchedX: false, stretchedY: false, fitSizeToContents: true }}
                tint={expandCollapse.arrowTint ?? undefined}
                alpha={wiredDisabledAlpha(isDisabled)}
                eventMode="none"
                layout={{ position: 'absolute', left: 0, top: expandCollapse.arrowY }}
            />
        </Region>
    );
};
