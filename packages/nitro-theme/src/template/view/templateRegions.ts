import { TemplateBinding } from '../templateBindings';
import { TemplateElement } from '../templateData';
import { TEMPLATE_LISTS } from '../templateLayout';

export const CLICKABLE_FACES = new Set([ 'button', 'button_thick', 'container_button', 'tab_button', 'tab_container_button', 'button_group_left', 'button_group_center', 'button_group_right', 'checkbox', 'radiobutton', 'iconbutton' ]);

/**
 * The windows drawn by a view of their own rather than as a plain region: a frame (which drags by its
 * header, `useFrameDrag`) and a bubble, which is one; a tab context, a container button, an item list.
 * Their drag params do not make them a `Region` - that would draw them without their skin.
 */
const OWN_VIEW_TAGS = new Set([ 'frame', 'bubble', 'tab_context', 'container_button' ]);
const draggableAsRegion = (element: TemplateElement) => !OWN_VIEW_TAGS.has(element.tag) && !TEMPLATE_LISTS[element.tag];

/**
 * `WindowMouseDragger`'s params: a `mouse_dragging_target` moves when a `mouse_dragging_trigger` in it
 * (or itself) is pressed - a card, a note, a plaque.
 */
export const dragTargetOf = (element: TemplateElement) => draggableAsRegion(element) && !!element.params?.events?.includes('dragTarget');
export const dragTriggerOf = (element: TemplateElement) => draggableAsRegion(element) && !!element.params?.events?.includes('dragTrigger');

/**
 * A window drawn as a `Region` rather than a plain box: one with a look that follows the pointer
 * (`dynamic_style`), a tooltip, or a click its window's code handles.
 */
export const isRegion = (element: TemplateElement, binding: TemplateBinding | undefined) => element.tag === 'region'
    || dragTargetOf(element)
    || dragTriggerOf(element)
    || !!element.dynamicStyle
    || !!binding?.onPointerOver
    || !!binding?.onPointerOut
    || !!binding?.onPointerMove
    || !!binding?.onPointerDown
    || !!binding?.onPointerUp
    || (!!binding?.onPointerTap && !CLICKABLE_FACES.has(element.tag));
