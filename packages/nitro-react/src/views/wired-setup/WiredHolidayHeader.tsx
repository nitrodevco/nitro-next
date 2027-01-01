/**
 * The moving picture on the dialog's banner over the holidays. The celebration is faded where the
 * dialog's name is over it.
 */
import { Graphics } from 'pixi.js';
import { ReactNode, useState } from 'react';

import { useClock } from '#base/hooks';
import { Box, FLASH_TEXT_GUTTER, LayoutImage, useTextureFromUrl } from '#base/theme';
import { isWiredNewYear, splitWiredHolidayRect, WIRED_HOLIDAY_FPS, wiredHolidayHeaderFrame, wiredHolidayHeaderLayout, WiredHolidayRect } from '#base/wired';

const FADED_ALPHA = 0.2;

const useHolidayTexture = (name: string) => useTextureFromUrl(LayoutImage(`habbo-user-defined-room-events-com/wired_holidays_${name}.png`));

/** Shows its children inside `rects` only. */
const Masked = ({ rects, alpha = 1, children }: { rects: readonly WiredHolidayRect[]; alpha?: number; children: ReactNode }) => {
    const [ mask, setMask ] = useState<Graphics | null>(null);

    return (
        <pixiContainer
            alpha={alpha}
            mask={mask ?? undefined}
        >
            <pixiGraphics
                ref={setMask}
                draw={(graphics: Graphics) => {
                    graphics.clear();

                    for (const { x, y, width, height } of rects) graphics.rect(x, y, width, height);

                    graphics.fill(0xffffff);
                }}
            />
            {children}
        </pixiContainer>
    );
};

export interface WiredHolidayHeaderProps {
    /** The banner's size. */
    width: number;
    height: number;
    /** The name on the banner, with its text field's gutters. */
    text: WiredHolidayRect;
    hasSourceTypeSelector: boolean;
}

export const WiredHolidayHeader = ({ width, height, text, hasSourceTypeSelector }: WiredHolidayHeaderProps) => {
    // As the dialog opens; it does not change under it.
    const [ newYear ] = useState(() => isWiredNewYear());
    const tick = Math.floor((useClock('monotonic', 1000 / WIRED_HOLIDAY_FPS) * WIRED_HOLIDAY_FPS) / 1000);
    const background = useHolidayTexture(newYear ? 'city' : 'sky');
    const sheetTexture = useHolidayTexture(newYear ? 'celebration' : 'fireworks');
    const snowTexture = useHolidayTexture('snow');
    const shadeTexture = useHolidayTexture('shade');
    const layout = wiredHolidayHeaderLayout({ width, height, newYear, textWidth: text.width - (FLASH_TEXT_GUTTER * 2), hasSourceTypeSelector });

    if (!layout || !background) return null;

    const { picture, shade } = layout;
    const { sheet, snow } = wiredHolidayHeaderFrame(tick, picture, newYear);
    const { covered, rest } = (sheet && newYear)
        ? splitWiredHolidayRect(sheet.at, { ...text, x: text.x - picture.x, y: text.y - picture.y })
        : { covered: null, rest: sheet ? [ sheet.at ] : [] };
    // The frame's rounded corners, where the picture reaches them.
    const cut = (row: number) => ((picture.y + row) === 0 ? 3 : (((picture.y + row) < 3) ? 1 : 0));
    const cutLeft = (row: number) => ((picture.x === 0) ? cut(row) : 0);
    const rows = [ 0, 1, 2 ].map(row => ({ x: cutLeft(row), y: row, width: picture.width - cutLeft(row) - cut(row), height: 1 }));

    const sheetAt = (key: string, rects: readonly WiredHolidayRect[], alpha?: number) => sheet && sheetTexture && (
        <Masked
            key={key}
            rects={rects}
            alpha={alpha}
        >
            <pixiSprite
                texture={sheetTexture}
                x={sheet.at.x - sheet.from.x}
                y={sheet.at.y - sheet.from.y}
            />
        </Masked>
    );

    return (
        <Box
            eventMode="none"
            pointerTransparent
            layout={{ position: 'absolute', left: picture.x, top: picture.y, width: picture.width, height: picture.height }}
        >
            <Masked rects={[ ...rows, { x: 0, y: 3, width: picture.width, height: Math.max(0, picture.height - 3) } ]}>
                <pixiSprite
                    texture={background}
                    x={layout.background.x}
                    y={layout.background.y}
                />
                {sheetAt('rest', rest)}
                {covered && sheetAt('covered', [ covered ], FADED_ALPHA)}
                {snowTexture && snow.map(({ x, y }, layer) => (
                    <pixiSprite
                        key={layer}
                        texture={snowTexture}
                        x={x}
                        y={y}
                    />
                ))}
                {shade && shadeTexture && (
                    <pixiSprite
                        texture={shadeTexture}
                        x={shade.x}
                        y={shade.y}
                    />
                )}
            </Masked>
        </Box>
    );
};
