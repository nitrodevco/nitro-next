/**
 * A pet's type from its figure string (`"<type> <palette> <color> ..."`), or -1 for no figure. Flash
 * reads the type off the pet's room user data, since the pet info packet carries the breed, not the
 * type. Compare the result with `PetType`.
 */
export const petTypeFromFigure = (figure: string | undefined): number => {
    const type = parseInt((figure ?? '').split(' ')[0], 10);

    return Number.isNaN(type) ? -1 : type;
};
