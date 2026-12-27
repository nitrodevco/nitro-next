/**
 * The me menu icon's picture: the own figure's face cut to a circle, registered under a name the
 * template's bitmap is bound to (`MeMenuNewIconLoader`).
 *
 * The old picture is let go only once the toolbar shows the new one. Destroyed while still drawn,
 * its source stayed in the UI stage's batch and the next rebuild of that batch threw (`[BindGroup]
 * the resource bound as 'textureSource2' was destroyed`), which stopped the ticker: a black screen
 * on changing outfits in the avatar editor.
 */
import { AvatarGenderType } from '@nitrodevco/nitro-api';
import { GetAssetManager, GetRenderer } from '@nitrodevco/nitro-renderer';
import { Container, Graphics, RenderTexture, Sprite, Texture } from 'pixi.js';
import { useEffect, useMemo } from 'react';

import { useAvatarImageTexture } from '#base/theme';
import { destroyOwnedTexture } from '#base/utils';

/** The face's window in the head image, at direction 3. */
const FACE_DIRECTION = 3;
const FACE_X = 21;
const FACE_Y = 30;
const FACE_SIZE = 50;
const CIRCLE_RADIUS = 20;

let serial = 0;

interface MeMenuPicture {
    name: string;
    picture: RenderTexture;
}

const drawPicture = (head: Texture): MeMenuPicture => {
    const container = new Container();
    const face = new Sprite(head);
    const circle = new Graphics().circle(FACE_SIZE / 2, FACE_SIZE / 2, CIRCLE_RADIUS).fill(0xffffff);

    face.position.set(-FACE_X, -FACE_Y);
    face.mask = circle;
    container.addChild(face, circle);

    const picture = RenderTexture.create({ width: FACE_SIZE, height: FACE_SIZE });

    GetRenderer().render({ container, target: picture, clear: true });
    container.destroy({ children: true });

    const name = `toolbar_me_menu_icon_${++serial}`;

    GetAssetManager().setTexture(name, picture);

    return { name, picture };
};

/**
 * A placeholder head gets no picture; it is drawn once the figure's libraries have landed. This
 * takes the render, not its texture: the finished head is drawn into the same pooled texture as its
 * placeholder, so the texture alone does not tell them apart, and the React compiler keys the memo
 * below on what it reads.
 */
const pictureOf = (render: { texture: Texture | undefined; placeholder: boolean }): MeMenuPicture | undefined => ((render.texture && !render.placeholder) ? drawPicture(render.texture) : undefined);

/**
 * The registered name of the me menu picture, once the head is drawn. It is drawn once per render of
 * the head, not per texture, which may get a finished figure after its placeholder. The previous
 * picture is let go after the toolbar has committed the new name, so no sprite draws it any more.
 */
export const useMeMenuIcon = (figure: string | undefined, gender: AvatarGenderType): string | undefined => {
    const render = useAvatarImageTexture(figure, gender, { headOnly: true, direction: FACE_DIRECTION });
    const icon = useMemo(() => pictureOf(render), [ render ]);

    useEffect(() => () => {
        if (!icon) return;

        GetAssetManager().removeTexture(icon.name);
        destroyOwnedTexture(icon.picture);
    }, [ icon ]);

    return icon?.name;
};
