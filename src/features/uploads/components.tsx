import {
  RiCloseLine,
  RiDeleteBinLine,
  RiFileTextLine,
  RiImageAddLine,
  RiImageLine,
  RiUploadCloud2Line,
} from '@remixicon/react';
import { type DragEvent, type ReactNode, useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/errors';
import type { Upload } from '@/shared/api/types';
import { cn, formatBytes, isImage } from '@/shared/lib/utils';
import { Spinner } from '@/shared/ui/Spinner';
import { uploadFiles } from './api';

/** Formada saqlanadigan fayl (yangi yuklangan yoki mavjud) */
export interface UploadedFile {
  upload_id: string;
  file_name: string;
  mime_type: string;
  size: number;
  url?: string | null;
}

export const fromUpload = (u: Upload): UploadedFile => ({
  upload_id: u.id,
  file_name: u.file_name,
  mime_type: u.mime_type,
  size: u.size,
  url: u.url,
});

interface DropzoneProps {
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  onFiles: (files: File[]) => void;
  className?: string;
  children: ReactNode;
}

/** Bosib tanlash yoki sudrab tashlash mumkin bo'lgan maydon */
export function Dropzone({ accept, multiple, disabled, onFiles, className, children }: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [dragOver, setDragOver] = useState(false);

  const pick = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (!disabled) pick(e.dataTransfer.files);
  };

  return (
    <label
      htmlFor={id}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
      className={cn(
        'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 text-center transition-colors hover:border-primary-300 hover:bg-primary-50/40',
        dragOver && 'border-primary-400 bg-primary-50',
        disabled && 'pointer-events-none opacity-60',
        className,
      )}
    >
      <input
        id={id}
        ref={inputRef}
        type="file"
        className="sr-only"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = '';
        }}
      />
      {children}
    </label>
  );
}

function useUploader() {
  const [progress, setProgress] = useState<number | null>(null);
  const run = async (files: File[]): Promise<UploadedFile[] | null> => {
    setProgress(0);
    try {
      const uploads = await uploadFiles(files, setProgress);
      return uploads.map(fromUpload);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Faylni yuklab boʻlmadi'));
      return null;
    } finally {
      setProgress(null);
    }
  };
  return { progress, uploading: progress !== null, run };
}

interface ImageUploadProps {
  value: UploadedFile | null;
  onChange: (value: UploadedFile | null) => void;
  invalid?: boolean;
  className?: string;
}

/** Bitta rasm yuklash (masalan, modul rasmi) */
export function ImageUpload({ value, onChange, invalid, className }: ImageUploadProps) {
  const { progress, uploading, run } = useUploader();

  const onFiles = async (files: File[]) => {
    const result = await run(files);
    if (result?.[0]) onChange(result[0]);
  };

  return (
    <div className={cn('relative', className)}>
      <Dropzone accept="image/*" onFiles={onFiles} disabled={uploading} className={cn('aspect-video max-h-60 overflow-hidden', invalid && 'border-red-300')}>
        {value?.url ? (
          <img src={value.url} alt="" className="size-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-2 p-6 text-slate-500">
            <RiImageAddLine size={32} className="text-slate-400" />
            <span className="text-sm font-medium text-slate-700">Rasm tanlang</span>
            <span className="text-xs">yoki shu yerga sudrab tashlang · JPG, PNG, WEBP</span>
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/80 text-sm text-slate-700">
            <Spinner size={24} className="text-primary-600" />
            {progress}%
          </div>
        )}
      </Dropzone>
      {value && !uploading && (
        <div className="absolute right-2 top-2 flex gap-1">
          <span className="pointer-events-none rounded-lg bg-slate-900/60 px-2 py-1 text-xs text-white backdrop-blur">Almashtirish uchun bosing</span>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="rounded-lg bg-slate-900/60 p-1 text-white backdrop-blur hover:bg-red-600"
            aria-label="Rasmni olib tashlash"
          >
            <RiCloseLine size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

interface FilesUploadProps {
  value: UploadedFile[];
  onChange: (value: UploadedFile[]) => void;
  accept?: string;
  hint?: string;
  max?: number;
}

/** Bir nechta fayl yuklash (ro'yxat ko'rinishida) */
export function FilesUpload({ value, onChange, accept, hint = 'PDF, DOCX, rasm va boshqa fayllar', max = 50 }: FilesUploadProps) {
  const { progress, uploading, run } = useUploader();

  const onFiles = async (files: File[]) => {
    const room = max - value.length;
    if (room <= 0) return toast.error(`Ko'pi bilan ${max} ta fayl`);
    const result = await run(files.slice(0, room));
    if (result) onChange([...value, ...result]);
  };

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {value.map((file) => (
            <FileRow
              key={file.upload_id}
              file={file}
              action={
                <button
                  type="button"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  onClick={() => onChange(value.filter((f) => f.upload_id !== file.upload_id))}
                  aria-label="Olib tashlash"
                >
                  <RiDeleteBinLine size={16} />
                </button>
              }
            />
          ))}
        </ul>
      )}
      <Dropzone accept={accept} multiple onFiles={onFiles} disabled={uploading} className="flex-row gap-3 px-4 py-4">
        {uploading ? (
          <>
            <Spinner className="text-primary-600" />
            <span className="text-sm text-slate-600">Yuklanmoqda… {progress}%</span>
          </>
        ) : (
          <>
            <RiUploadCloud2Line size={22} className="text-slate-400" />
            <span className="text-left text-sm">
              <span className="font-medium text-primary-600">Fayl qo'shish</span>
              <span className="block text-xs text-slate-500">{hint}</span>
            </span>
          </>
        )}
      </Dropzone>
    </div>
  );
}

export function FileRow({ file, action, children }: { file: UploadedFile; action?: ReactNode; children?: ReactNode }) {
  const Icon = isImage(file.mime_type) ? RiImageLine : RiFileTextLine;
  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      {isImage(file.mime_type) && file.url ? (
        <img src={file.url} alt="" className="size-9 shrink-0 rounded-lg object-cover" />
      ) : (
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <Icon size={18} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        {children ?? (
          <a
            href={file.url ?? undefined}
            target="_blank"
            rel="noreferrer"
            className="block truncate text-sm font-medium text-slate-800 hover:text-primary-600"
          >
            {file.file_name}
          </a>
        )}
        <div className="text-xs text-slate-500">{formatBytes(file.size)}</div>
      </div>
      {action}
    </li>
  );
}
