import { useSystemStore } from '../useSystemStore';

/** Resolves `${key}` placeholders in server text. */
export const useInterpolate = () => useSystemStore(x => x.interpolate);
