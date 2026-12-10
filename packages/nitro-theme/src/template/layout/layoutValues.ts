import type { TemplateValue } from '../templateData';

/** AS3's `int(...)` of a coordinate: towards zero. */
export const int = (value: number) => Math.trunc(value);

/** A layout variable Flash reads as a `Boolean`: `true`, or the XML's text of it. */
export const flashBool = (value: TemplateValue | undefined) => value === true || value === 'true';
