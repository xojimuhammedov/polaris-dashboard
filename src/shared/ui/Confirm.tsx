import { RiErrorWarningLine } from '@remixicon/react';
import { create } from 'zustand';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmOptions {
  title: string;
  description?: string;
  confirmText?: string;
  danger?: boolean;
}

interface ConfirmState {
  options: ConfirmOptions | null;
  resolve: ((ok: boolean) => void) | null;
}

const useConfirmStore = create<ConfirmState>(() => ({ options: null, resolve: null }));

/** `if (await confirm({ title: "O'chirilsinmi?" })) { ... }` */
export function confirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => useConfirmStore.setState({ options, resolve }));
}

export function ConfirmHost() {
  const { options, resolve } = useConfirmStore();
  const close = (ok: boolean) => {
    resolve?.(ok);
    useConfirmStore.setState({ options: null, resolve: null });
  };

  return (
    <Modal
      isOpen={!!options}
      onClose={() => close(false)}
      size="sm"
      title={
        <span className="flex items-center gap-2">
          {options?.danger && <RiErrorWarningLine className="text-red-500" size={22} />}
          {options?.title}
        </span>
      }
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            Bekor qilish
          </Button>
          <Button variant={options?.danger ? 'danger' : 'primary'} onClick={() => close(true)} autoFocus>
            {options?.confirmText ?? 'Tasdiqlash'}
          </Button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-slate-600">{options?.description ?? 'Davom etasizmi?'}</p>
    </Modal>
  );
}
