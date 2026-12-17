import { Box } from '../../../Box';
import { Button } from '../../../Button';
import { ButtonGroupCenter } from '../../../ButtonGroupCenter';
import { ButtonGroupLeft } from '../../../ButtonGroupLeft';
import { ButtonGroupRight } from '../../../ButtonGroupRight';
import { ButtonThick } from '../../../ButtonThick';
import { CloseButton } from '../../../CloseButton';
import { ContainerButton } from '../../../ContainerButton';
import { IconButton } from '../../../IconButton';
import { TabButton } from '../../../TabButton';
import { toCssHexColor } from '../../../utils';
import { knownTemplateTextStyle } from '../../measureTemplateText';
import { TemplateElement } from '../../templateData';
import { BUTTON_FILL, FILL } from '../templateRects';
import { tooltipOf } from '../templateValues';
import { TemplateFace } from './TemplateFace';

/** `ButtonController` hands a button's own `text_style` to its label, over its skin's. */
const buttonTextStyleOf = (element: TemplateElement) => knownTemplateTextStyle(element.vars.text_style);

const buttonFace: TemplateFace = ({ element, context, binding, variant, tintColor, text }) => (
    <Button
        variant={variant}
        textStyle={binding?.labelStyle ?? buttonTextStyleOf(element)}
        textColor={(binding?.labelColor !== undefined) ? toCssHexColor(binding.labelColor) : undefined}
        tintColor={tintColor}
        tooltip={tooltipOf(element, context, binding)}
        tooltipDelay={binding?.tooltipDelay}
        disabled={binding?.disabled}
        pressed={binding?.pressed}
        onPointerTap={binding?.onPointerTap}
        layout={BUTTON_FILL}
    >
        {(binding?.labelVisible === false) ? undefined : text}
    </Button>
);

const buttonThickFace: TemplateFace = ({ element, context, binding, variant, tintColor, text }) => (
    <ButtonThick
        variant={variant}
        textStyle={buttonTextStyleOf(element)}
        tintColor={tintColor}
        tooltip={tooltipOf(element, context, binding)}
        tooltipDelay={binding?.tooltipDelay}
        disabled={binding?.disabled}
        onPointerTap={binding?.onPointerTap}
        layout={BUTTON_FILL}
    >
        {text}
    </ButtonThick>
);

const buttonGroupLeftFace: TemplateFace = ({ element, context, binding, variant, text }) => (
    <ButtonGroupLeft
        variant={variant}
        textStyle={buttonTextStyleOf(element)}
        selected={binding?.selected}
        tooltip={tooltipOf(element, context, binding)}
        tooltipDelay={binding?.tooltipDelay}
        onPointerTap={binding?.onPointerTap}
        layout={BUTTON_FILL}
    >
        {text}
    </ButtonGroupLeft>
);

const buttonGroupCenterFace: TemplateFace = ({ element, context, binding, variant, text }) => (
    <ButtonGroupCenter
        variant={variant}
        textStyle={buttonTextStyleOf(element)}
        selected={binding?.selected}
        tooltip={tooltipOf(element, context, binding)}
        tooltipDelay={binding?.tooltipDelay}
        onPointerTap={binding?.onPointerTap}
        layout={BUTTON_FILL}
    >
        {text}
    </ButtonGroupCenter>
);

const buttonGroupRightFace: TemplateFace = ({ element, context, binding, variant, text }) => (
    <ButtonGroupRight
        variant={variant}
        textStyle={buttonTextStyleOf(element)}
        selected={binding?.selected}
        tooltip={tooltipOf(element, context, binding)}
        tooltipDelay={binding?.tooltipDelay}
        onPointerTap={binding?.onPointerTap}
        layout={BUTTON_FILL}
    >
        {text}
    </ButtonGroupRight>
);

const containerButtonFace: TemplateFace = ({ element, context, binding, content, variant, tintColor }) => (
    <ContainerButton
        variant={variant}
        tintColor={tintColor}
        tooltip={tooltipOf(element, context, binding)}
        tooltipDelay={binding?.tooltipDelay}
        disabled={binding?.disabled || binding?.disableSection}
        pressed={binding?.pressed}
        onPointerTap={binding?.onPointerTap}
        layout={FILL}
    >
        {binding?.disableSection
            ? (
                    <Box
                        pointerTransparent
                        alpha={0.5}
                        layout={FILL}
                    >
                        {content}
                    </Box>
                )
            : content}
    </ContainerButton>
);

const iconButtonFace: TemplateFace = ({ element, context, binding, variant }) => (
    <IconButton
        variant={variant}
        tooltip={tooltipOf(element, context, binding)}
        tooltipDelay={binding?.tooltipDelay}
        disabled={binding?.disabled}
        onPointerTap={binding?.onPointerTap}
        layout={FILL}
    />
);

const closeButtonFace: TemplateFace = ({ variant }) => (
    <CloseButton
        variant={variant}
        layout={{ position: 'absolute', left: 0, top: 0 }}
    />
);

/**
 * A `tab_container_button` is only its skin (no window layout, so no title of its own): its
 * children - a label, a bitmap - draw what it shows.
 */
const tabButtonFace: TemplateFace = ({ element, context, binding, variant, text }) => (
    <TabButton
        variant={variant}
        selected={binding?.selected}
        tooltip={tooltipOf(element, context, binding)}
        tooltipDelay={binding?.tooltipDelay}
        onPointerTap={binding?.onPointerTap}
        layout={FILL}
    >
        {(element.tag === 'tab_button') ? text : undefined}
    </TabButton>
);

/** The buttons (`ButtonController` and those built on it, `TabButtonController`). */
export const BUTTON_FACES: Readonly<Record<string, TemplateFace>> = {
    button: buttonFace,
    button_thick: buttonThickFace,
    button_group_left: buttonGroupLeftFace,
    button_group_center: buttonGroupCenterFace,
    button_group_right: buttonGroupRightFace,
    container_button: containerButtonFace,
    iconbutton: iconButtonFace,
    closebutton: closeButtonFace,
    tab_button: tabButtonFace,
    tab_container_button: tabButtonFace,
};
