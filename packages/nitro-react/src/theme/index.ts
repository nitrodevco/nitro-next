/**
 * The client's theme: `@nitrodevco/nitro-theme`, shared with Nitro Studio, wired into the client
 * (`themeHost`), plus what only the client has: the room stage under the UI (`PixiApplicationRoot`)
 * and the widgets that read its translations, ticker or templates.
 */
import './themeHost';

export * from './CountdownWidget';
export * from './HierarchicalDropdown';
export * from './ProgressIndicatorWidget';
export * from './RunningNumberWidget';
export * from './TemplateWindow';
export * from './UpdatingTimeStampWidget';
export * from './useTemplate';
export * from './useTemplateFitHeight';
export * from './useTemplateFrame';
export * from '@nitrodevco/nitro-theme';
// Over the theme's own: the client's puts its room stage under the UI.
export { PixiApplicationRoot } from './PixiApplicationRoot';
