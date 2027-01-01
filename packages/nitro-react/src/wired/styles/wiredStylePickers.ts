/** The variable picker's colours outside the coloured themes: its template's own. */
import type { WiredStylePicker } from './WiredStyle';

export const PLAIN_WIRED_PICKER: WiredStylePicker = {
    borderVariant: '12',
    subListVariant: '12',
    borderColor: null,
    assetPrefix: '',
    textColor: '#000000',
    placeholderColor: '#808080',
    arrowColor: '#777777',
    splitterColor: '#dddddd',
    emptyColor: '#333333',
    tabRowColor: null,
    tabs: {
        selected: { fill: '#e0e0e0', shadow: '#aaaaaa', blend: 0.6 },
        hovered: { fill: '#efefef', shadow: '#cccccc', blend: 0.5 },
        idle: { fill: '#fafafa', shadow: '#dddddd', blend: 0.4 },
    },
    rows: { text: '#555555', hoveredText: '#555555', hovered: '#e0e0e0', even: '#efefef', odd: '#fafafa' },
};

/** Illumina only puts its input border around the picker. */
export const ILLUMINA_WIRED_PICKER: WiredStylePicker = { ...PLAIN_WIRED_PICKER, borderVariant: '105' };
