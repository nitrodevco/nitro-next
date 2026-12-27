import { useViewportSize } from '#base/hooks';
import { Region, TemplateWindows, ThemeImage, useTextureFromUrl } from '#base/theme';

import { FurnitureTemplatePanel } from './FurnitureTemplatePanel';

/**
 * A photo hung on the wall (`ExternalImageWidget`, `stories_image_widget_xml`). The layout's
 * geometry is only a placeholder: everything is sized around the photo, which gets a 1px black
 * outline. The window is centred, or pinned 50 from the edge on an axis the photo does not fit (the
 * stage less 100 across, less 200 down).
 *
 * The sender and the date show only for a photo that has a sender. Not ported: the moderator's name
 * copy (`name_copy_wrapper`) and the share area.
 */
export interface FurnitureExternalImageViewProps {
    imageUrl: string;
    creatorName: string;
    /** Milliseconds since the epoch; 0 for a photo that never carried one. */
    time: number;
    caption: string;
    /** Shown for a poster, or for a selfie under `stories.report.selfie.enabled`. */
    reportVisible: boolean;
    onReport: () => void;
    /** Shown from controller level 4 up, never for an inventory item. */
    removeVisible: boolean;
    onRemove: () => void;
    /** Shown for two or more wall items of the type in the room. */
    browseVisible: boolean;
    /** 1 for next, -1 for previous. */
    onBrowse: (step: number) => void;
    /** `senderNameButton`: the sender's profile. */
    onSender: () => void;
    onClose: () => void;
}

/** 10 beside each browse button, 71 above and below the photo. */
const HORIZONTAL_ITEM_SPACING = 10;
const VERTICAL_SPACE = 71;
/** The `previousButton` / `nextButton` regions' width. */
const BROWSE_BUTTON_SIZE = 64;
/** `imageLoader`'s layout size, filled black (less its 1px outline) until the photo is in. */
const EMPTY_IMAGE_SIZE = 322;

export const FurnitureExternalImageView = ({ imageUrl, creatorName, time, reportVisible, onReport, removeVisible, onRemove, browseVisible, onBrowse, onSender, onClose }: FurnitureExternalImageViewProps) => {
    const viewport = useViewportSize();
    const texture = useTextureFromUrl(imageUrl || undefined);
    const date = new Date(time);

    // The photo's size plus its outline.
    const imageWidth = texture ? (texture.width + 2) : EMPTY_IMAGE_SIZE;
    const imageHeight = texture ? (texture.height + 2) : EMPTY_IMAGE_SIZE;
    const width = imageWidth + (HORIZONTAL_ITEM_SPACING * 4) + (BROWSE_BUTTON_SIZE * 2);
    const height = imageHeight + (VERTICAL_SPACE * 2);
    const photoWidth = imageWidth - 2;
    const photoHeight = imageHeight - 2;

    const arrange = ({ find, root }: TemplateWindows) => {
        const window = root();
        const image = find('imageLoader');
        const previous = find('previousButton');
        const next = find('nextButton');
        const border = find('bgBorder');
        const sender = find('senderNameButton');
        const creationDate = find('creationDate');
        const buttons = find('buttonContainer');

        if (!window || !image || !previous || !next || !border || !sender || !creationDate || !buttons) return;

        image.setRectangle(image.x, image.y, imageWidth, imageHeight);
        previous.setX(HORIZONTAL_ITEM_SPACING);
        border.setRectangle(0, 0, border.width, border.height);
        image.setRectangle((HORIZONTAL_ITEM_SPACING * 2) + previous.width, VERTICAL_SPACE, image.width, image.height);
        window.setHeight(image.height + (VERTICAL_SPACE * 2));
        border.setHeight(window.height);
        window.setWidth(image.width + (HORIZONTAL_ITEM_SPACING * 4) + (previous.width * 2));
        border.setWidth(window.width);
        sender.setX(image.x + image.width - sender.width - 3);
        creationDate.setRectangle(image.x + 3, image.y + image.height, creationDate.width, creationDate.height);
        sender.setY(image.y + image.height);
        buttons.setRectangle(border.x + border.width - buttons.width, 0, buttons.width, buttons.height);
        next.setX(image.x + image.width + HORIZONTAL_ITEM_SPACING);

        // The browse buttons sit in the middle of the window's height, or of the stage's.
        const middle = Math.trunc(((border.height > viewport.height) ? (viewport.height / 2) : (border.height / 2)) - (previous.height / 2));

        previous.setY(middle);
        next.setY(middle);
    };

    return (
        <FurnitureTemplatePanel
            id="habbo-room-ui-com/stories_image_widget_xml"
            position={{
                x: (texture && (((viewport.width - 100) / texture.width) < 1)) ? 50 : Math.trunc((viewport.width - width) * 0.5),
                y: (texture && (((viewport.height - 200) / texture.height) < 1)) ? 50 : Math.trunc((viewport.height - height) * 0.5),
            }}
            size={{ width, height }}
            arrange={arrange}
            bindings={{
                imageLoader: {
                    children: (
                        <>
                            <Region
                                backgroundColor="#000000"
                                layout={{ position: 'absolute', left: 0, top: 1, width: imageWidth, height: photoHeight }}
                            />
                            <Region
                                backgroundColor="#000000"
                                layout={{ position: 'absolute', left: 1, top: 0, width: photoWidth, height: imageHeight }}
                            />
                            {texture && (
                                <ThemeImage
                                    texture={texture}
                                    layout={{ position: 'absolute', left: 1, top: 1, width: photoWidth, height: photoHeight }}
                                />
                            )}
                        </>
                    ),
                },
                reportButtonContainer: { visible: reportVisible },
                reportButton: { onPointerTap: onReport },
                removeButtonContainer: { visible: removeVisible },
                removebutton: { onPointerTap: onRemove },
                closebutton: { onPointerTap: onClose },
                previousButton: { visible: browseVisible, onPointerTap: () => onBrowse(-1) },
                nextButton: { visible: browseVisible, onPointerTap: () => onBrowse(1) },
                senderNameButton: { visible: !!creatorName.length, onPointerTap: onSender },
                senderName: { caption: creatorName, setCaptionAfterBuild: true },
                creationDate: { caption: creatorName.length ? `${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}` : '', setCaptionAfterBuild: true },
            }}
        />
    );
};
