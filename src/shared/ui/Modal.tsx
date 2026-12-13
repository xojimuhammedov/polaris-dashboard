import { RiCloseLine } from '@remixicon/react';
import type { ReactNode } from 'react';
import { Dialog, Heading, Modal as AriaModal, ModalOverlay } from 'react-aria-components';
import { cn } from '@/shared/lib/utils';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Saqlanayotganda tashqariga bosib yopib bo'lmasin */
  isDismissable?: boolean;
}

const sizes = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' };

export function Modal({ isOpen, onClose, title, description, children, footer, size = 'md', isDismissable = true }: ModalProps) {
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      isDismissable={isDismissable}
      isKeyboardDismissDisabled={!isDismissable}
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-slate-900/40 p-0 backdrop-blur-[2px] data-[entering]:animate-in data-[entering]:fade-in data-[exiting]:animate-out data-[exiting]:fade-out sm:items-center sm:p-4"
    >
      <AriaModal
        className={cn(
          'w-full rounded-t-2xl bg-white shadow-xl data-[entering]:animate-in data-[entering]:zoom-in-95 data-[entering]:slide-in-from-bottom-4 sm:rounded-2xl',
          sizes[size],
        )}
      >
        <Dialog className="flex max-h-[92vh] flex-col outline-none">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
            <div>
              <Heading slot="title" className="text-lg font-semibold text-slate-900">
                {title}
              </Heading>
              {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={!isDismissable}
              className="-mr-2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-40"
              aria-label="Yopish"
            >
              <RiCloseLine size={20} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer && <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-3.5 rounded-b-2xl">{footer}</div>}
        </Dialog>
      </AriaModal>
    </ModalOverlay>
  );
}
