import { RiLink, RiUploadCloud2Line, RiVideoLine } from '@remixicon/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/errors';
import { cn, formatBytes, formatDuration } from '@/shared/lib/utils';
import { Field, Input } from '@/shared/ui/Form';
import { Spinner } from '@/shared/ui/Spinner';
import { readVideoDuration, uploadLargeFile } from '../uploads/api';
import { Dropzone } from '../uploads/components';
import type { LessonVideoInput } from './api';

export type VideoMode = 'none' | 'upload' | 'url';

export interface VideoDraft {
  mode: VideoMode;
  upload?: { upload_id: string; file_name: string; size: number } | null;
  url: string;
  minutes: string;
  seconds: string;
}

export const emptyVideoDraft: VideoDraft = { mode: 'none', upload: null, url: '', minutes: '', seconds: '' };

export function draftDuration(d: VideoDraft): number | null {
  const total = (Number(d.minutes) || 0) * 60 + (Number(d.seconds) || 0);
  return total > 0 ? total : null;
}

/** Formadagi qoralamani API formatiga o'tkazadi; xato bo'lsa matn qaytaradi */
export function draftToVideo(d: VideoDraft): { video: LessonVideoInput | null } | { error: string } {
  const duration = draftDuration(d);
  if (d.mode === 'none') return { video: null };
  if (d.mode === 'upload') {
    if (!d.upload) return { error: 'Video faylni yuklang yoki "Videosiz" ni tanlang' };
    return { video: { upload_id: d.upload.upload_id, duration } };
  }
  if (!/^https?:\/\/\S+$/i.test(d.url.trim())) return { error: "Video havolasini to'g'ri kiriting (https://…)" };
  return { video: { url: d.url.trim(), duration } };
}

const MODES: { value: VideoMode; label: string; icon: typeof RiVideoLine }[] = [
  { value: 'upload', label: 'Fayl yuklash', icon: RiUploadCloud2Line },
  { value: 'url', label: 'Havola (YouTube va b.)', icon: RiLink },
  { value: 'none', label: 'Videosiz', icon: RiVideoLine },
];

interface Props {
  value: VideoDraft;
  onChange: (value: VideoDraft) => void;
  /** "Videosiz" variantini yashirish (masalan, mavjud videoni almashtirishda) */
  hideNone?: boolean;
}

export function VideoInput({ value, onChange, hideNone }: Props) {
  const [progress, setProgress] = useState<number | null>(null);
  const set = (patch: Partial<VideoDraft>) => onChange({ ...value, ...patch });

  const onFile = async ([file]: File[]) => {
    if (!file.type.startsWith('video/')) return toast.error('Faqat video fayl yuklang (MP4, MOV, WEBM)');
    setProgress(0);
    try {
      const [duration, upload] = await Promise.all([readVideoDuration(file), uploadLargeFile(file, setProgress)]);
      onChange({
        ...value,
        upload: { upload_id: upload.id, file_name: upload.file_name, size: upload.size },
        minutes: duration ? String(Math.floor(duration / 60)) : value.minutes,
        seconds: duration ? String(duration % 60) : value.seconds,
      });
      toast.success('Video yuklandi');
    } catch (e) {
      toast.error(getErrorMessage(e, 'Videoni yuklab boʻlmadi'));
    } finally {
      setProgress(null);
    }
  };

  const uploading = progress !== null;

  return (
    <div className="space-y-4">
      <div className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
        {MODES.filter((m) => !(hideNone && m.value === 'none')).map(({ value: mode, label, icon: Icon }) => (
          <button
            key={mode}
            type="button"
            disabled={uploading}
            onClick={() => set({ mode })}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
              value.mode === mode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800',
            )}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {value.mode === 'upload' && (
        <Dropzone accept="video/*" onFiles={onFile} disabled={uploading} className="gap-2 px-6 py-8">
          {uploading ? (
            <>
              <Spinner size={26} className="text-primary-600" />
              <div className="text-sm font-medium text-slate-700">Yuklanmoqda… {progress}%</div>
              <div className="h-1.5 w-56 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full bg-primary-600 transition-all" style={{ width: `${progress}%` }} />
              </div>
              <div className="text-xs text-slate-500">Sahifani yopmang</div>
            </>
          ) : value.upload ? (
            <>
              <RiVideoLine size={30} className="text-primary-600" />
              <div className="text-sm font-medium text-slate-800">{value.upload.file_name}</div>
              <div className="text-xs text-slate-500">
                {formatBytes(value.upload.size)} · {formatDuration(draftDuration(value))} · boshqasini tanlash uchun bosing
              </div>
            </>
          ) : (
            <>
              <RiUploadCloud2Line size={30} className="text-slate-400" />
              <div className="text-sm font-medium text-slate-700">Video faylni tanlang yoki shu yerga tashlang</div>
              <div className="text-xs text-slate-500">MP4, MOV, WEBM · katta fayllar ham bo'ladi</div>
            </>
          )}
        </Dropzone>
      )}

      {value.mode === 'url' && (
        <Field label="Video havolasi" hint="YouTube, Vimeo yoki to'g'ridan-to'g'ri .mp4 havola">
          <Input value={value.url} onChange={(e) => set({ url: e.target.value })} placeholder="https://youtu.be/…" />
        </Field>
      )}

      {value.mode !== 'none' && (
        <Field label="Davomiyligi" hint={value.mode === 'upload' ? 'Fayldan avtomatik aniqlanadi, kerak bo‘lsa tuzating' : 'Progressni hisoblash uchun kerak'}>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={0}
              className="w-24 tabular-nums"
              value={value.minutes}
              onChange={(e) => set({ minutes: e.target.value })}
              placeholder="0"
            />
            <span className="text-sm text-slate-500">daqiqa</span>
            <Input
              type="number"
              min={0}
              max={59}
              className="w-24 tabular-nums"
              value={value.seconds}
              onChange={(e) => set({ seconds: e.target.value })}
              placeholder="0"
            />
            <span className="text-sm text-slate-500">soniya</span>
          </div>
        </Field>
      )}
    </div>
  );
}
