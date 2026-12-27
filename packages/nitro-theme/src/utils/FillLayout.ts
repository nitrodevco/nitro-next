/**
 * Stretches a node over its parent's whole box. The `100%` size is stated as well as the insets,
 * since insets alone do not size a leaf (`@pixi/layout` defaults it to the texture's size).
 */
import type { BoxLayout } from '../Box';

export const FillLayout: BoxLayout = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' };
