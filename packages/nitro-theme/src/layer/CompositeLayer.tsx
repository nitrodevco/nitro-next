import { tintedLayerTexture, usePixiTexture } from '../hooks';
import { ThemeTintMode } from '../utils';
import { insetLayout, LayerInsets } from './layerLayout';

export interface CompositeLayerPieceProps extends LayerInsets {
    textureKey: string;
    /** Centre on the axis that has no inset (a Flash skin entity scaled `center`) instead of pinning it to the start. */
    alignSelf?: 'center';
}

const CompositeLayerPieceSprite = ({ piece, tintColor, tintMode }: { piece: CompositeLayerPieceProps; tintColor?: string; tintMode?: ThemeTintMode }) => {
    const texture = usePixiTexture(piece.textureKey);

    if (!texture) return null;

    const drawn = tintedLayerTexture(texture, tintColor, tintMode);

    // Pins the start inset when neither inset is set: a box with `justifyContent: 'center'` would
    // otherwise re-centre the piece.
    const left = piece.left ?? (piece.right === undefined && !piece.alignSelf ? 0 : undefined);
    const top = piece.top ?? (piece.bottom === undefined && !piece.alignSelf ? 0 : undefined);

    return (
        <pixiSprite
            texture={drawn.texture}
            tint={drawn.tint}
            eventMode="none"
            layout={{ ...insetLayout({ ...piece, left, top }), alignSelf: piece.alignSelf }}
        />
    );
};

/**
 * A skin that is not one nine-slice grid, drawn as all its entities: sprites pinned, stretched or
 * centred by the insets turbo-admin's `SkinArt` derives from the scale mode.
 */
export const CompositeLayer = ({ pieces, tintColor, tintMode }: {
    pieces: CompositeLayerPieceProps[];
    tintColor?: string;
    tintMode?: ThemeTintMode;
}) => (
    <>
        {pieces.map((piece, index) => (
            <CompositeLayerPieceSprite
                key={index}
                piece={piece}
                tintColor={tintColor}
                tintMode={tintMode}
            />
        ))}
    </>
);
