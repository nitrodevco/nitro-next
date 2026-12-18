/**
 * A Flash window template drawn with the theme: the `<layout>` a `WindowParser` builds, as data
 * (`TemplateElement`), each element the theme component its type is - a `frame` a `Frame`, a `button` a
 * `Button`, a `text` a `ThemeText`, a `static_bitmap` a `ThemeImage` - at the rect the template gives
 * it, its `style` the variant, its `color` the tint.
 *
 * A template's one root window is drawn at its origin: its own `x`/`y` are where the designer left it
 * on screen, and the window's code places it.
 *
 * It draws a template at its own size, which is where every element's rect is exact: the scale
 * params (`relative_*_scale_*`) only say where an element goes when its parent is resized, and a
 * template drawn as it stands is not. What a window's code does with its named elements
 * (`findChildByName`) comes in as `bindings` (`templateBindings`): a caption, whether it shows, a
 * click. Its texts (`${key}`) are read through `resolveText`, and its bitmaps (`asset_uri`) through
 * `imageUrl`.
 *
 * Takes a template converted by `layoutToTemplate` (variables typed, colours numbers) or Studio's
 * preview of one (everything the XML's text).
 */
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';

import { Box } from '../Box';
import { FrameProps } from '../Frame';
import { FrameOverride, FrameSize } from '../utils';
import { localizeCaption } from './localizeCaption';
import { isMarkupTemplateText, measureTemplateText, withBoundBold } from './measureTemplateText';
import { resolveTemplateNames, TemplateBindings, TemplateBindingStore, TemplateExpander, TemplateItemBindings, TemplateWindows } from './templateBindings';
import { skinUnder, Template, TemplateElement, templateSkinKey } from './templateData';
import { layoutTemplate, LayoutWindow, TEMPLATE_LISTS, TemplateArrange } from './templateLayout';
import { TemplateScrollStore } from './templateScrollStore';
import { buttonLabelOf } from './view/buttonLabel';
import { ElementView } from './view/ElementView';
import { ScrollLinksContext, scrollLinksOf } from './view/scrollLinks';
import { TemplateViewContext } from './view/templateViewContext';
import { useFittedBitmapSizes } from './view/useFittedBitmapSizes';

export type { Template, TemplateElement } from './templateData';

export interface TemplateViewProps {
    template: Template;
    /** A caption's `${key}`: the text it names, or `undefined` to show the key. */
    resolveText?: (key: string) => string | undefined;
    /** Where a bitmap the template names (`asset_uri`) is. */
    imageUrl?: (asset: string) => string;
    /** What the window's code does with its named elements. */
    bindings?: TemplateBindings;
    /**
     * Not Flash's: what each clone of a list is drawn with in place of its item's own `bindings` -
     * extensions' item bindings over the code's (`TemplateWindow` passes it while any is added).
     */
    itemBindings?: TemplateItemBindings;
    /** Draws the `visible="false"` elements too, faded. */
    showHidden?: boolean;
    /** Gives each frame an id of its own, for the window layer. */
    idPrefix?: string;
    /**
     * The window's size, when its code or its scaler sets one: the root window is resized to it and
     * its children follow by their relative scale. Its layout size otherwise.
     */
    width?: number;
    height?: number;
    /**
     * What the window's code does once the layout is built: moves and sizes windows by what it measures,
     * through the window model (`LayoutWindow.setRectangle`, `textWidth`). Runs on every layout.
     */
    arrange?: (windows: TemplateWindows) => void;
    /**
     * How the window manager opens the root frame, when the template is a window of its own
     * (`buildFromXML(xml, 1)`): its id on the desktop, where it opens, and what its close button
     * does (`findChildByTag("close").procedure`). It is dragged like any window. Without it, a root
     * frame is drawn where the template is, fixed. Its `onHelp` is the window manager's
     * `helpButtonAction` (`openHelpPage`), which `buildFromXML` gives the root frame. Its
     * `onPointerTap` is the window's `procedure` hearing a `WME_CLICK` anywhere in it, after the
     * window clicked has had it (a bubble closed by a click elsewhere in the window).
     */
    frame?: TemplateFrameOptions;
    /**
     * Not Flash's: the look template patches give the window's root frame (`rootFrameOverride`), over
     * what the window's code binds and over `frame.overrides`.
     */
    rootOverride?: FrameOverride;
}

export type TemplateFrameOptions = Required<Pick<FrameProps, 'id'>> & Pick<FrameProps, 'defaultPosition' | 'centered' | 'onPositionChange' | 'onClose' | 'resizeDirection' | 'rememberPosition' | 'themePosition' | 'rememberSize' | 'closeButtonVisible' | 'closeButtonVariant' | 'onHelp' | 'onPointerTap' | 'onPointerDown' | 'headerChildren'> & {
    /**
     * The frame is a modal dialog's (`buildModalDialogFromXML`), drawn inside a `ModalDialog`: it stays
     * in the modal's layer, which centres it, rather than going onto the window desktop under the
     * modal's backdrop. Its close and its drag work as a window's.
     */
    modal?: boolean;
    /**
     * Whether the user can drag the window (on by default). Off for a frame Flash does not move: a
     * modal dialog's, or one whose layout is no drag target (`nestBreedingSuccess`).
     */
    draggable?: boolean;
    /**
     * The user resized the window with its scaler (`WE_RESIZED` reaching the window's procedure), or
     * a size kept from before was put back: the code that sizes what the window holds hears it, as
     * `FriendListView.onWindow` turns the window's height into its tab's.
     */
    onResize?: (size: FrameSize | null) => void;
};

export type { TemplateItem, TemplateWindows } from './templateBindings';

/**
 * A template drawn with the theme, at its own size.
 *
 * `bindings` may be a new object every render - an inline literal is the expected use. Its keys are
 * resolved to elements once per set of keys (`resolveTemplateNames`), and only the elements whose
 * binding draws differently redraw (`TemplateBindingStore`). `resolveText` and `imageUrl` should be
 * stable: a new one redraws every element, which is what a change of language needs.
 */
export const TemplateView = ({ template, resolveText, imageUrl, bindings, itemBindings, showHidden = false, idPrefix = 'template-', width, height, arrange, frame, rootOverride }: TemplateViewProps) => {
    const [ store ] = useState(() => new TemplateBindingStore());
    // The size the user dragged the window to; the template is laid out at it.
    const [ frameSize, setFrameSize ] = useState<FrameSize | null>(null);
    // A template's one root window is drawn at its origin; the copy is made once, so it stays the
    // element bindings resolve to and a memoised view keeps.
    const sources = useMemo(() => (template.elements.length === 1 ? [ { ...template.elements[0], x: 0, y: 0 } ] : template.elements), [ template ]);
    // The clones the code adds, made into elements of their own; the rest are the template's.
    const [ expander ] = useState(() => new TemplateExpander());
    const { elements, byElement, missing: missingKeys, arranges, skins } = expander.expand(sources, bindings, itemBindings);
    const [ scroll ] = useState(() => new TemplateScrollStore());
    const scrollLinks = scrollLinksOf(elements);
    const bitmapSizeOf = useFittedBitmapSizes(elements, byElement, imageUrl);
    const missing = missingKeys.join('\n');

    const context = useMemo<TemplateViewContext>(() => ({
        // A text may name another (`${key}` in its value): read through, a few levels deep.
        resolveText: (caption) => {
            let text = caption ?? '';

            for (let depth = 0; depth < 4 && text.includes('${'); depth++) text = text.replace(/\$\{([^}]+)\}/g, (whole, key: string) => resolveText?.(key) ?? whole);

            return text;
        },
        imageUrl,
        store,
        showHidden,
        idPrefix,
        frame,
        rootOverride,
        scroll,
        onFrameResize: (size) => {
            setFrameSize(size);
            frame?.onResize?.(size);
        },
        skins: template.skins,
    }), [ resolveText, imageUrl, store, showHidden, idPrefix, frame, rootOverride, scroll, template.skins ]);

    // A list's `show` over its items; otherwise the binding, over the layout.
    const shownBy = new Map<TemplateElement, boolean>();

    for (const [ element, binding ] of byElement) {
        if (binding.show && TEMPLATE_LISTS[element.tag]) {
            for (const child of element.children) shownBy.set(child, binding.show.includes(child.name ?? ''));
        }
    }

    // The window's size: the user's along the axis they resize, else the code's.
    const resizes = frame?.resizeDirection ?? 'none';
    const layoutWidth = ((resizes === 'x' || resizes === 'all') ? frameSize?.width : undefined) ?? width;
    const layoutHeight = ((resizes === 'y' || resizes === 'all') ? frameSize?.height : undefined) ?? height;

    const windowsIn = (scope: readonly TemplateElement[], windowOf: (element: TemplateElement) => LayoutWindow | undefined): TemplateWindows => ({
        find: (key) => {
            const element = resolveTemplateNames(scope, [ key ]).targets.get(key);

            return element ? windowOf(element) : undefined;
        },
        root: () => windowOf(scope[0]),
    });
    // Each clone as its code sets it up, before its own clones are added to it; once the layout is
    // built, the window's own code.
    const setups = new Map(arranges.map(({ scope, arrange: setup }) => [ scope, (windowOf: (element: TemplateElement) => LayoutWindow | undefined) => setup(windowsIn([ scope ], windowOf)) ]));
    const arrangeAll: TemplateArrange | undefined = arrange ? windowOf => arrange(windowsIn(elements, windowOf)) : undefined;

    // The rects the window's rules settle on, the texts measured as they will draw (cached by text).
    const rects = layoutTemplate(elements, {
        captionOf: element => byElement.get(element)?.htmlText ?? localizeCaption(byElement.get(element)?.caption ?? element.caption, context.resolveText),
        builtCaptionOf: element => (byElement.get(element)?.setCaptionAfterBuild ? localizeCaption(element.caption, context.resolveText) : undefined),
        // A text whose code set its `htmlText` is sized as markup, as it is drawn, in its style sheet.
        measure: (element, text, wrapWidth, fontSize) => measureTemplateText(withBoundBold(element, byElement.get(element)?.bold), text, wrapWidth, (byElement.get(element)?.htmlText !== undefined) || isMarkupTemplateText(element), byElement.get(element)?.styleSheet, fontSize),
        visibleOf: element => shownBy.get(element) ?? byElement.get(element)?.visible ?? !element.hidden,
        // A clone made from another template - a catalogue widget's view - brings that template's skins.
        skinOf: (element) => {
            const key = templateSkinKey(element.tag, element.style);
            const skin = template.skins?.[key] ?? skins[key];

            return skin && skinUnder(skin, element.style);
        },
        scrollTargets: scrollLinks.scrollTargets,
        autoHideScrollBarOf: element => byElement.get(element)?.autoHideScrollBar ?? true,
        spacingOf: element => byElement.get(element)?.spacing,
        verticalSpacingOf: element => byElement.get(element)?.verticalSpacing,
        setupOf: element => setups.get(element),
        buttonLabelOf: element => buttonLabelOf(element, byElement.get(element)?.labelStyle),
        bitmapSizeOf,
        fitsToBitmapOf: element => !!byElement.get(element)?.fitToBitmap,
    }, (layoutWidth !== undefined || layoutHeight !== undefined) ? { width: layoutWidth ?? template.width, height: layoutHeight ?? template.height } : undefined, arrangeAll);
    const rootRect = elements.length === 1 ? rects.get(elements[0]) : undefined;

    // The root window is where its code puts it: drawn at its origin whatever its resize alignment did.
    if (rootRect) rects.set(elements[0], { ...rootRect, x: 0, y: 0 });

    // During render, so the elements that draw in this pass read this render's state; the ones
    // memoised past it are told in the layout effect, before the frame is shown.
    store.update(byElement, rects);

    useLayoutEffect(() => store.commit());

    // A bound name the loaded template does not have: the layout changed under the code that binds it.
    useEffect(() => {
        if (missing) console.warn(`Template "${template.name}" has no element for binding ${missing.split('\n').map(key => `"${key}"`).join(', ')}`);
    }, [ template.name, missing ]);

    return (
        // Opened as a window, the frame is on the desktop and this box holds nothing in its flow.
        <Box
            pointerTransparent
            layout={{ position: frame ? 'absolute' : 'relative', width: rootRect?.width ?? template.width, height: rootRect?.height ?? template.height }}
        >
            <ScrollLinksContext.Provider value={scrollLinks}>
                {elements.map((element, index) => (
                    <ElementView
                        key={String(index)}
                        element={element}
                        context={context}
                        id={String(index)}
                    />
                ))}
            </ScrollLinksContext.Provider>
        </Box>
    );
};
