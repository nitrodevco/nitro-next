/**
 * Whether a layout means "stretch between my insets" on an axis (both insets, no size). A Yoga
 * container does stretch so, but a leaf keeps its texture's size, so leaf components then host
 * themselves in a stretching container.
 */
import { BoxLayout } from '../Box';

export const insetStretchAxes = (layout: BoxLayout | undefined, explicitWidth?: number, explicitHeight?: number): { x: boolean; y: boolean } => ({
    x: !!layout && layout.left !== undefined && layout.right !== undefined && layout.width === undefined && explicitWidth === undefined,
    y: !!layout && layout.top !== undefined && layout.bottom !== undefined && layout.height === undefined && explicitHeight === undefined,
});
