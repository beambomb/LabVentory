import { useEffect, useRef } from 'react';
import type { ComponentItem } from '../types/component';

interface DeleteConfirmDialogProps {
  item: ComponentItem | null;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: (id: string) => Promise<void>;
}

export function DeleteConfirmDialog({
  item,
  submitting,
  onCancel,
  onConfirm,
}: DeleteConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (item && !dialog.open) {
      dialog.showModal();
    } else if (!item && dialog.open) {
      dialog.close();
    }
  }, [item]);

  const handleConfirm = async () => {
    if (!item) return;
    await onConfirm(item.item_id);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-dialog-title"
      className="modal-dialog modal-dialog--sm"
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={onCancel}
    >
      <div className="modal-header">
        <h1 id="delete-dialog-title" className="modal-title">
          Hapus komponen?
        </h1>
        <button
          type="button"
          className="btn-icon"
          aria-label="Tutup dialog"
          onClick={onCancel}
        >
          ×
        </button>
      </div>

      <div className="modal-body">
        <p className="confirm-copy">
          Data <strong>{item?.name}</strong> dengan kode <code>{item?.item_id}</code> akan
          dihapus permanen dari inventaris.
        </p>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn--secondary"
            autoFocus
            disabled={submitting}
            onClick={onCancel}
          >
            Batal
          </button>
          <button
            type="button"
            className="btn btn--danger"
            disabled={submitting}
            onClick={handleConfirm}
          >
            {submitting ? 'Menghapus...' : 'Hapus'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
