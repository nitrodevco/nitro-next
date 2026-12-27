import { TemplateWindow } from '#base/theme';

/**
 * The stand-in for furniture whose real dialog was never built (`PlaceholderView`, `placeholder`
 * layout). The layout's two lines are literal English, not `${...}` keys, so there is no key for a
 * hotel to translate.
 */
export interface FurniturePlaceholderViewProps {
    onClose: () => void;
}

export const FurniturePlaceholderView = ({ onClose }: FurniturePlaceholderViewProps) => (
    <TemplateWindow
        id="habbo-room-ui-com/placeholder"
        frame={{ id: 'ph_frame', defaultPosition: { x: 200, y: 300 }, rememberPosition: false, onClose }}
    />
);
