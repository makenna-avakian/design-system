import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../Button/Button';
import { Modal } from '../Modal/Modal';
import { TextField } from '../TextField/TextField';

export interface ConfirmDialogProps {
  open: boolean;
  /** Name the action and the thing: "Delete “Spring launch”?" (DST-02). */
  title: ReactNode;
  /** The consequence: what else is affected, and whether it can be undone (DST-02). */
  description?: ReactNode;
  /** Repeat the verb from the title: "Delete project", never "OK" or "Yes" (BTN-02, DST-02). */
  confirmLabel: string;
  cancelLabel?: string;
  /** `destructive` (default) uses the destructive button and focuses Cancel first, the safe choice. */
  tone?: 'destructive' | 'default';
  /**
   * For big, irreversible actions: the person must type this text before the confirm
   * button turns on (DST-03). Usually the name of the thing being deleted.
   */
  confirmationText?: string;
  /** Runs on confirm. If it returns a promise, the button shows a spinner until it settles. */
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  /** Extra content, e.g. a list of what will be affected. */
  children?: ReactNode;
}

/**
 * Asks "are you sure?" before something destructive or hard to undo (DST-01).
 * Built on Modal, so it has the same keyboard and focus behavior.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'destructive',
  confirmationText,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  const [typed, setTyped] = useState('');
  const [pending, setPending] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Start fresh each time the dialog opens.
  useEffect(() => {
    if (open) {
      setTyped('');
      setPending(false);
    }
  }, [open]);

  const needsTyping = Boolean(confirmationText);
  const typedOk = !needsTyping || typed.trim() === confirmationText;

  const handleConfirm = async () => {
    if (!typedOk || pending) return;
    const result = onConfirm();
    if (result instanceof Promise) {
      setPending(true);
      try {
        await result;
      } finally {
        setPending(false);
      }
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!pending) onCancel();
      }}
      title={title}
      description={description}
      size="sm"
      closeOnBackdropClick={false}
      hideCloseButton
      initialFocusRef={needsTyping ? inputRef : tone === 'destructive' ? cancelRef : undefined}
      footer={
        <>
          <Button ref={cancelRef} variant="secondary" onClick={onCancel} disabled={pending}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'destructive' ? 'destructive' : 'primary'}
            onClick={handleConfirm}
            disabled={!typedOk}
            loading={pending}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
      {needsTyping ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleConfirm();
          }}
        >
          <TextField
            ref={inputRef}
            label={
              <>
                Type <strong>{confirmationText}</strong> to confirm
              </>
            }
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </form>
      ) : null}
    </Modal>
  );
}
