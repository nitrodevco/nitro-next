/**
 * The reception (`WidgetContainerLayout`): `landing_view_default_dynamic_layout` at the desktop's size.
 *
 * The bottom slot has no relative scale, so it stays where the 822-high layout puts it. A client
 * module can take it over (`hotelView.addWidget`), or replace the backdrop, which hides the
 * background bitmaps.
 *
 * Not ported: the custom layouts of `landing.view.layoutxml`; such a hotel gets the default one.
 */
import { useMemo } from 'react';

import { AvatarImage } from '#base/components/AvatarImage';
import { useClientModulesStore } from '#base/context/client-modules';
import { BOTTOM_SLOT_LANDING_VIEW_WIDGETS, HOTEL_VIEW_BOTTOM_SLOT, hotelViewCommonSettings, hotelViewPaneWidths, hotelViewSlotWidget, useConfigData, useSystemStore } from '#base/context/system';
import { useOwnUserFigure, useOwnUserGender } from '#base/context/user';
import { useViewportSize } from '#base/hooks';
import { findTemplateChild, Template, TemplateBinding, TemplateElement, TemplateItem, TemplateWindow, useTemplateLibrary } from '#base/theme';
import { ClientModuleHotelViewLayersView } from '#base/views/client-modules/ClientModuleHotelViewLayersView';
import { ClientModuleHotelViewWidgetView } from '#base/views/client-modules/ClientModuleHotelViewWidgetView';

import { HotelViewMovingObjects } from './HotelViewMovingObjects';
import { HotelViewSlotWidget } from './HotelViewSlotWidget';
import { HOTEL_VIEW_LIBRARY, hotelViewTemplate, hotelViewTemplateId } from './hotelViewTemplate';
import { useHotelViewWidgetGrid } from './HotelViewWidgetGrid';

const GRID_PLACEHOLDER = 'placeholder_dynamic_widget_slots';
const AVATAR_PLACEHOLDER = 'widget_placeholder_avatarimage';
const BOTTOM_SLOT_PLACEHOLDER = 'widget_placeholder_bottom_slot';

/** A plain window with no relative scale, as the bottom slot widgets' own roots are. */
const bottomSlotHolder = (placeholder: TemplateElement): TemplateElement => ({
    tag: 'container',
    name: BOTTOM_SLOT_PLACEHOLDER,
    x: placeholder.x,
    y: placeholder.y,
    width: placeholder.width,
    height: placeholder.height,
    params: { parentGraphics: true },
    vars: {},
    children: [],
});

export const HotelView = () => {
    const { width, height } = useViewportSize();
    const config = useConfigData();
    const templates = useTemplateLibrary(HOTEL_VIEW_LIBRARY);
    const backgrounds = useSystemStore(x => x.hotelViewBackgrounds);
    const backgroundReplaced = useClientModulesStore(x => x.hotelViewLayers.some(layer => layer.replacesBackground));
    const figure = useOwnUserFigure();
    const gender = useOwnUserGender();
    const bottomWidget = hotelViewSlotWidget(config, HOTEL_VIEW_BOTTOM_SLOT);
    const bottomModuleWidget = useClientModulesStore(x => x.hotelViewWidgets.findLast(widget => widget.slot === HOTEL_VIEW_BOTTOM_SLOT));
    const landing = hotelViewTemplate(templates, 'landing_view_default_dynamic_layout');
    const avatarImage = hotelViewTemplate(templates, 'avatar_image');
    const grid = useHotelViewWidgetGrid(templates);
    const content = landing && findTemplateChild(landing.elements, 'content_background');
    const bottomPlaceholder = content && findTemplateChild(content.children, BOTTOM_SLOT_PLACEHOLDER);
    const bottomHolder = useMemo(() => bottomPlaceholder && bottomSlotHolder(bottomPlaceholder), [ bottomPlaceholder ]);

    if (!landing || !content || !avatarImage || !grid) return null;

    const background = (name: string): TemplateBinding | undefined => {
        const state = backgrounds[name];

        if (state && backgroundReplaced) return { visible: false };

        return state && { visible: state.visible, ...(state.uri ? { asset: state.uri } : {}) };
    };

    /** The widget's window in the placeholder's place. */
    const placed = (placeholder: TemplateElement, from: Template | TemplateElement, binding: TemplateBinding): TemplateItem => ({
        key: placeholder.name ?? '',
        from,
        bindings: { '': binding },
        arrange: ({ root }) => {
            root()?.setX(placeholder.x);
            root()?.setY(placeholder.y);
        },
    });

    /** The bottom slot's widget in the placeholder's place, else the placeholder hidden. */
    const bottomSlot = (placeholder: TemplateElement): TemplateItem => {
        if (!bottomHolder || (!bottomModuleWidget && !BOTTOM_SLOT_LANDING_VIEW_WIDGETS.has(bottomWidget))) return { key: BOTTOM_SLOT_PLACEHOLDER, from: placeholder, bindings: { '': { visible: false } } };

        if (bottomModuleWidget) {
            const moduleWidget = (
                <ClientModuleHotelViewWidgetView
                    widget={bottomModuleWidget}
                    width={hotelViewPaneWidths(config).left}
                />
            );

            return { key: BOTTOM_SLOT_PLACEHOLDER, from: bottomHolder, bindings: { '': { children: moduleWidget } } };
        }

        const widget = (
            <HotelViewSlotWidget
                type={bottomWidget}
                slot={HOTEL_VIEW_BOTTOM_SLOT}
                code={null}
                settings={hotelViewCommonSettings(config)}
            />
        );

        return { key: BOTTOM_SLOT_PLACEHOLDER, from: bottomHolder, bindings: { '': { children: widget } } };
    };

    const items = content.children.map((child, index): TemplateItem => {
        switch (child.name) {
            case GRID_PLACEHOLDER:
                return grid.item;
            case AVATAR_PLACEHOLDER:
                return placed(child, avatarImage, {
                    children: figure && (
                        <AvatarImage
                            figure={figure}
                            gender={gender}
                            direction={2}
                            scale={1}
                        />
                    ),
                });
            case BOTTOM_SLOT_PLACEHOLDER:
                return bottomSlot(child);
            case 'warning':
                return { key: 'warning', from: child, bindings: { '': { visible: false } } };
            case 'moving_objects_container':
                return {
                    key: 'moving_objects_container',
                    from: child,
                    bindings: {
                        '': {
                            children: (
                                <>
                                    <HotelViewMovingObjects
                                        width={width}
                                        height={height}
                                    />
                                    <ClientModuleHotelViewLayersView
                                        width={width}
                                        height={height}
                                    />
                                </>
                            ),
                        },
                    },
                };
            default: {
                const binding = child.name ? background(child.name) : undefined;

                return { key: child.name ?? String(index), from: child, ...(binding ? { bindings: { '': binding } } : {}) };
            }
        }
    });

    return (
        <TemplateWindow
            id={hotelViewTemplateId('landing_view_default_dynamic_layout')}
            width={width}
            height={height}
            bindings={{ content_background: { items } }}
            arrange={grid.arrange}
        />
    );
};
