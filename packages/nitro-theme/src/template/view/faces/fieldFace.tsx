import { TextInput } from '../../../TextInput';
import { templateFontSize, templateTextFormat, templateTextStyle } from '../../measureTemplateText';
import { TemplateFieldScroll } from '../../TemplateScroll';
import { FILL } from '../templateRects';
import { TemplateScrolledField } from '../TemplateScrolledField';
import { flashBool, flashColor, flashString } from '../templateValues';
import { TemplateFace } from './TemplateFace';

/**
 * `TextFieldController`: the field its code reads and writes - its caption the text, its colour
 * and italic the code's (a search field's grey italic placeholder). A `password` window is the
 * same field with `displayAsPassword` on.
 */
const fieldFace: TemplateFace = ({ element, context, binding, caption }) => {
    const color = flashColor(binding?.color ?? element.vars.text_color);
    const { fontFamily, flash } = templateTextFormat(element);
    const layoutMaxChars = Number(element.vars.max_chars) > 0 ? Number(element.vars.max_chars) : undefined;
    const maxChars = (binding?.maxChars !== undefined) ? (binding.maxChars > 0 ? binding.maxChars : undefined) : layoutMaxChars;
    // `TextController.background` / `color`: the field filled in the window's colour - white when it
    // has none - when the layout or the code gives it a background, or in the colour the code sets.
    const fill = (binding?.backgroundColor !== undefined)
        ? flashColor(binding.backgroundColor)
        : ((binding?.background ?? element.background) ? (flashColor(element.color) ?? { hex: '#ffffff', alpha: 1 }) : undefined);

    // `TextField.wordWrap`: the layout's, unless the code sets it.
    const wordWrap = binding?.wordWrap ?? flashBool(element.vars.word_wrap);
    const field = (scroll?: TemplateFieldScroll) => (
        <TextInput
            value={caption}
            onChange={text => binding?.onChange?.(text)}
            onEnter={() => binding?.onEnter?.()}
            onKeyDown={(event) => {
                binding?.onKeyDown?.(event.key);
            }}
            onFocusChange={focused => (focused ? binding?.onFocus?.() : binding?.onBlur?.())}
            restrict={binding?.restrict ?? (flashString(element.vars.restrict) || undefined)}
            // `TextFieldController`'s `max_chars`, `word_wrap` / `multiline`, `display_as_password` and `always_show_selection`.
            maxLength={maxChars}
            multiline={flashBool(element.vars.multiline) || wordWrap || undefined}
            // `word_wrap` alone wraps the text; only `multiline` takes Enter as a new line. A
            // `multiline` field without `word_wrap` keeps each line whole (`TextField.wordWrap` is
            // false until the layout sets it) - the floor plan's rows in `floor_plan_export_import`.
            lineBreaks={flashBool(element.vars.multiline)}
            wordWrap={wordWrap}
            password={(element.tag === 'password') || flashBool(element.vars.display_as_password) || undefined}
            alwaysShowSelection={flashBool(element.vars.always_show_selection) || undefined}
            // Focus the code gives or takes (`ITextFieldWindow.focus()`); left alone, the user's.
            focused={binding?.focused}
            // A range the code selects (`ITextFieldWindow.setSelection`), once per request.
            selectionAfterChange={binding?.selectRange?.begin}
            selectionEndAfterChange={binding?.selectRange?.end}
            selectionRequestId={binding?.selectRange?.request}
            // A disabled field (`Util.disableSection`) shows its text and takes no typing.
            editable={binding?.disabled ? false : undefined}
            tabEnabled={binding?.tabEnabled}
            textStyle={templateTextStyle(element)}
            fontFamily={fontFamily}
            fontSize={templateFontSize(element)}
            textColor={color?.hex ?? '#000000'}
            flashFormat={{ ...flash, ...(binding?.italic !== undefined && { italic: binding.italic }) }}
            flashPlacement
            backgroundColor={fill?.hex ?? null}
            focusedBackgroundColor={fill?.hex ?? null}
            // `TextController`'s `border`: the `TextField`'s one-pixel border, in `border_color` (black by default).
            border={flashBool(element.vars.border) ? (flashColor(element.vars.border_color)?.hex ?? '#000000') : undefined}
            // The layout's scrollbars on the field, and `mouse_wheel_enabled` (`TextField.mouseWheelEnabled`, on by default).
            scroll={scroll && { ...scroll, wheel: element.vars.mouse_wheel_enabled === undefined || flashBool(element.vars.mouse_wheel_enabled) }}
            layout={FILL}
        />
    );

    return (
        <TemplateScrolledField
            element={element}
            store={context.scroll}
            scrollV={binding?.scrollV}
            scrollH={binding?.scrollH}
        >
            {field}
        </TemplateScrolledField>
    );
};

export const FIELD_FACES: Readonly<Record<string, TemplateFace>> = {
    input: fieldFace,
    password: fieldFace,
};
