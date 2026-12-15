/**
 * [Hệ thống cốt lõi] Custom hook hỗ trợ truy cập bàn phím (bẫy Focus, phím Esc) cho các cửa sổ hộp thoại Modal.
 * @author nat
 */
import { RefObject, useEffect, useRef } from 'react';

const activeDialogStack: symbol[] = [];

export function useDialogA11y<T extends HTMLElement = HTMLDivElement>(
  isOpen: boolean,
  onClose: () => void
): RefObject<T | null> {
  const dialogRef = useRef<T>(null);
  const dialogIdRef = useRef(Symbol('accessible-dialog'));
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const dialogId = dialogIdRef.current;
    activeDialogStack.push(dialogId);

    const getFocusableElements = () => {
      if (!dialogRef.current) return [];
      return Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.getClientRects().length > 0);
    };

    const timer = setTimeout(() => {
      const focusables = getFocusableElements();
      if (focusables.length > 0) {
        focusables[0].focus();
      }
    }, 50);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (activeDialogStack[activeDialogStack.length - 1] !== dialogId) return;

      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab') {
        const elements = getFocusableElements();
        if (elements.length === 0) return;
        const first = elements[0];
        const last = elements[elements.length - 1];

        const focusOutsideDialog = !dialogRef.current?.contains(document.activeElement);
        if (event.shiftKey) {
          if (document.activeElement === first || focusOutsideDialog) {
            last.focus();
            event.preventDefault();
          }
        } else {
          if (document.activeElement === last || focusOutsideDialog) {
            first.focus();
            event.preventDefault();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      const stackIndex = activeDialogStack.lastIndexOf(dialogId);
      if (stackIndex !== -1) activeDialogStack.splice(stackIndex, 1);
      previousFocus?.focus();
    };
  }, [isOpen]);

  return dialogRef;
}
