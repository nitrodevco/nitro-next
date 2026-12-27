import { useStore } from 'zustand';

import { CameraStore, cameraStore } from './store/CameraStore';

export function useCameraStore<T>(selector: (state: CameraStore) => T) {
    return useStore(cameraStore, selector);
}
