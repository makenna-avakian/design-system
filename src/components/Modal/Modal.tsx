import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import { CloseIcon } from '../../icons';
import { cx } from '../../utils/cx';
import { IconButton } from '../IconButton/IconButton';
import './Modal.css';

export interface ModalProps {
  /** Whether the dialog is showing. The parent owns this state. */
  open: boolean;
  /** Called when the person presses Escape, clicks the backdrop or the close button. */
  onClose: () => void;
  /** Short title, sentence case (CNT-01). Also the dialog's accessible name. */
  title: ReactNode;
  /** One or two sentences under the title. Read out when the dialog opens. */
  description?: ReactNode;
  children?: ReactNode;
  /** Buttons. Put the primary action last, and use only one (BTN-01). */
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Element to focus when the dialog opens. Defaults to the first focusable element. */
  initialFocusRef?: RefObject<HTMLElement>;
  /** Close when the backdrop is clicked. Turn off for forms people could lose work in. */
  closeOnBackdropClick?: boolean;
  /** Hide the X button (Escape still works). */
  hideCloseButton?: boolean;
  className?: string;
}

/**
 * A modal dialog for a focused task. Uses the native `<dialog>` element, so focus
 * stays inside while it is open and returns to the trigger when it closes (A11Y-03).
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  initialFocusRef,
  closeOnBackdropClick = true,
  hideCloseButton = false,
  className,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', ''); // very old browsers and some test environments
      initialFocusRef?.current?.focus();
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [open, initialFocusRef]);

  return (
    <dialog
      ref={dialogRef}
      className={cx('fw-modal', `fw-modal--${size}`, className)}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        // Escape: let the parent decide, so `open` stays the single source of truth.
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        // The browser can close the dialog on its own (e.g. a second Escape press). Keep state in sync.
        if (open) onClose();
      }}
      onClick={(event) => {
        // The panel fills the dialog, so a click whose target is the dialog itself hit the backdrop.
        if (closeOnBackdropClick && event.target === event.currentTarget) onClose();
      }}
    >
      {open ? (
        <div className="fw-modal__panel">
          <div className="fw-modal__header">
            <div className="fw-modal__heading">
              <h2 className="fw-modal__title" id={titleId}>
                {title}
              </h2>
              {description ? (
                <p className="fw-modal__description" id={descriptionId}>
                  {description}
                </p>
              ) : null}
            </div>
            {hideCloseButton ? null : (
              <IconButton
                className="fw-modal__close"
                label="Close dialog"
                icon={<CloseIcon />}
                showTooltip={false}
                onClick={onClose}
              />
            )}
          </div>
          {children ? <div className="fw-modal__body">{children}</div> : null}
          {footer ? <div className="fw-modal__footer">{footer}</div> : null}
        </div>
      ) : null}
    </dialog>
  );
}
