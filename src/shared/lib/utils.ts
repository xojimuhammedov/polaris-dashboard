import { type ClassValue, clsx } from 'clsx';
import dayjs from 'dayjs';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export function formatPrice(value: number | null | undefined) {
  if (!value) return 'Bepul';
  return `${new Intl.NumberFormat('ru-RU').format(value).replace(/,/g, ' ')} so'm`;
}

export function formatDate(value: string | null | undefined, withTime = false) {
  if (!value) return '—';
  return dayjs(value).format(withTime ? 'DD.MM.YYYY HH:mm' : 'DD.MM.YYYY');
}

/** 905 -> "15:05", 3725 -> "1:02:05" */
export function formatDuration(seconds: number | null | undefined) {
  if (!seconds || seconds < 0) return '—';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** 36000 -> "10 soat" , 5400 -> "1 soat 30 daq" */
export function formatTotalDuration(seconds: number | null | undefined) {
  if (!seconds) return '0 daq';
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return [h && `${h} soat`, m && `${m} daq`].filter(Boolean).join(' ') || '1 daq';
}

export function formatBytes(bytes: number | null | undefined) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`;
}

const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k',
  л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's',
  ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h',
};

/** "Gid tayyorlash kursi" -> "gid-tayyorlash-kursi" */
export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[ʻʼ'`‘’]/g, '')
    .split('')
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join('')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export const isImage = (mime?: string | null) => !!mime?.startsWith('image/');

/** Ro'yxat yangi tartibda bo'lsa, joyi o'zgargan elementlarni qaytaradi */
export function positionChanges(items: { id: string; position: number }[]) {
  return items.map((item, index) => ({ id: item.id, position: index, prev: item.position })).filter((c) => c.prev !== c.position);
}

export const byPosition = <T extends { position: number }>(a: T, b: T) => a.position - b.position;

/** So'rovlarni ketma-ket yuborish (pozitsiyalar bir-biriga xalaqit bermasligi uchun) */
export async function runSequential<T>(items: T[], fn: (item: T) => Promise<unknown>) {
  for (const item of items) await fn(item);
}

/** Xato allaqachon toast orqali ko'rsatilganda promise'ni jim yakunlash uchun */
export const noop = () => {};
