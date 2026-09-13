import { create } from 'zustand'

export type ActiveUpload = {
  fileName: string;
  progress: number;
  status: 'uploading_to_server' | 'processing_drive' | 'success' | 'error';
  xhr?: XMLHttpRequest;
}

interface UploadStore {
  activeUpload: ActiveUpload | null;
  setActiveUpload: (upload: ActiveUpload | null) => void;
  updateProgress: (progress: number) => void;
  setStatus: (status: ActiveUpload['status']) => void;
  cancelUpload: () => void;
}

export const useUploadStore = create<UploadStore>((set, get) => ({
  activeUpload: null,
  setActiveUpload: (upload) => set({ activeUpload: upload }),
  updateProgress: (progress) => set((state) => ({
    activeUpload: state.activeUpload ? { ...state.activeUpload, progress } : null
  })),
  setStatus: (status) => set((state) => ({
    activeUpload: state.activeUpload ? { ...state.activeUpload, status } : null
  })),
  cancelUpload: () => {
    const xhr = get().activeUpload?.xhr;
    if (xhr) xhr.abort();
    set({ activeUpload: null });
  }
}))
