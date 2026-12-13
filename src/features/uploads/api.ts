import axios from 'axios';
import { api } from '@/shared/api/client';
import type { Upload } from '@/shared/api/types';

type Progress = (percent: number) => void;

/** POST /uploads — oddiy multipart yuklash (rasmlar, PDF va boshqa fayllar) */
export async function uploadFiles(files: File[], onProgress?: Progress): Promise<Upload[]> {
  const form = new FormData();
  for (const file of files) form.append('files', file);
  const { data } = await api.post<Upload[]>('/uploads', form, {
    onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
  });
  return data;
}

interface PresignedResponse {
  upload: Upload;
  form: {
    method: string;
    url: string;
    fields: Record<string, string>;
    file_field: string;
    max_size: number;
    expires_at: string;
  };
}

/**
 * Katta fayl (video) uchun: presigned forma -> MinIO'ga to'g'ridan-to'g'ri -> complete.
 * MinIO so'roviga Authorization header QO'SHILMAYDI (alohida axios).
 */
export async function uploadLargeFile(file: File, onProgress?: Progress): Promise<Upload> {
  const { data } = await api.post<PresignedResponse>('/uploads/presigned', {
    file_name: file.name,
    mime_type: file.type || 'application/octet-stream',
    size: file.size,
  });

  const form = new FormData();
  for (const [key, value] of Object.entries(data.form.fields)) form.append(key, value);
  form.append(data.form.file_field || 'file', file);

  await axios.request({
    method: data.form.method || 'POST',
    url: data.form.url,
    data: form,
    onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
  });

  const { data: completed } = await api.post<Upload>(`/uploads/${data.upload.id}/complete`);
  return completed;
}

/** Video faylning davomiyligini (soniya) brauzerda aniqlash */
export function readVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(video.duration) ? Math.round(video.duration) : null);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    video.src = url;
  });
}
