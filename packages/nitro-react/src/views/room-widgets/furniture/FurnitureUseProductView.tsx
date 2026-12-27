import { TemplateBindings, TemplateWindow, TemplateWindows, useTemplate, useTemplateFrame } from '#base/theme';

/** The frame fitted round the controller it was given. */
const fitFrame = ({ root }: TemplateWindows) => root()?.resizeToFitContent();

export interface FurnitureUseProductViewProps {
    /** The `use_product_widget_frame*_xml` the product's view builds. */
    frameTemplate: string;
    /** The `use_product_controller_*_xml` it puts in the frame's content. */
    controllerTemplate: string;
    /** Over the frame's own caption, where the view sets one. */
    caption?: string;
    /** What the view sets in the controller beyond its buttons: its preview, mostly. */
    bindings?: TemplateBindings;
    /** The texts' parameters: the pet's or product's name. */
    parameters?: Readonly<Record<string, Record<string, string>>>;
    /** Fits the frame round the controller; only the pet products' view does. */
    fitToContent?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

/**
 * The "use this product" dialog every room product shares: a `use_product_widget_frame*_xml` frame
 * with the product's `use_product_controller_*_xml` in it. Each controller carries its own texts;
 * the view fills in the preview and the parameters they name.
 */
export const FurnitureUseProductView = ({ frameTemplate, controllerTemplate, caption, bindings, parameters, fitToContent = false, onConfirm, onCancel }: FurnitureUseProductViewProps) => {
    const content = useTemplate(controllerTemplate);
    const frame = useTemplateFrame({ id: 'use_product', centered: true, rememberPosition: false, onClose: onCancel });

    if (!content) return null;

    return (
        <TemplateWindow
            id={frameTemplate}
            frame={frame}
            parameters={parameters}
            arrange={fitToContent ? fitFrame : undefined}
            bindings={{
                '': {
                    ...(caption !== undefined ? { caption } : {}),
                    added: [ {
                        key: 'content',
                        from: content,
                        bindings: {
                            ...bindings,
                            save_button: { onPointerTap: onConfirm },
                            cancel_text: { onPointerTap: onCancel },
                        },
                    } ],
                },
            }}
        />
    );
};
