/**
 * The yellow light volter; see `createVolterLightStyle`. Its frame is the one that takes the yellow
 * frame skin (Flash `style` 2).
 */
import { createVolterLightStyle } from './VolterLightWiredStyle';
import { WiredStyle } from './WiredStyle';

export const VOLTER_YELLOW_WIRED_STYLE: WiredStyle = createVolterLightStyle({
    name: 'volter_yellow',
    frameColor: '#fac200',
    backgroundColor: '#faea7c',
    advancedBackgroundColor: '#f4d25f',
    frameVariant: '2',
});
