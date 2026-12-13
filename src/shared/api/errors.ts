import { isAxiosError } from 'axios';

const STATUS_MESSAGES: Record<number, string> = {
  401: 'Sessiya muddati tugadi. Qaytadan kiring.',
  403: "Bu amal uchun ruxsat yo'q.",
  404: 'Maʼlumot topilmadi.',
  413: 'Fayl hajmi juda katta.',
  415: 'Bu turdagi faylni yuklab boʻlmaydi.',
  429: "Juda ko'p so'rov yuborildi. Biroz kutib, qayta urinib ko'ring.",
  503: "Xizmat vaqtincha ishlamayapti. Keyinroq urinib ko'ring.",
};

/** API xatosini foydalanuvchiga ko'rsatiladigan matnga aylantiradi */
export function getErrorMessage(error: unknown, fallback = "Nimadir xato ketdi. Qayta urinib ko'ring."): string {
  if (isAxiosError(error)) {
    if (!error.response) return "Server bilan aloqa yo'q. Internetni tekshiring.";
    const { status, data } = error.response as { status: number; data?: { message?: string | string[] } };
    const message = data?.message;
    if (Array.isArray(message) && message.length) return message.join('\n');
    if (typeof message === 'string' && message) {
      // 401/429/503 da server matnidan ko'ra tushunarli o'zbekcha matn yaxshiroq
      return STATUS_MESSAGES[status] && [401, 429, 503].includes(status) ? STATUS_MESSAGES[status] : message;
    }
    return STATUS_MESSAGES[status] ?? fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function getErrorStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}
