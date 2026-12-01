import { useEffect, useRef, useState } from 'react';
import type {
  Category,
  ComponentItem,
  Condition,
  CreateComponentPayload,
  UpdateComponentPayload,
} from '../types/component';
import { CATEGORY_OPTIONS, CONDITION_OPTIONS } from '../utils/inventory';

interface ComponentFormDialogProps {
  open: boolean;
  editingItem: ComponentItem | null;
  submitting: boolean;
  onClose: () => void;
  onCreate: (payload: CreateComponentPayload, photoFile: File | null) => Promise<void>;
  onUpdate: (id: string, payload: UpdateComponentPayload, photoFile: File | null) => Promise<void>;
}

export function ComponentFormDialog({
  open,
  editingItem,
  submitting,
  onClose,
  onCreate,
  onUpdate,
}: ComponentFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isEdit = Boolean(editingItem);

  const [itemId, setItemId] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('MICROCONTROLLER');
  const [stockQty, setStockQty] = useState('0');
  const [minStock, setMinStock] = useState('5');
  const [drawerLocation, setDrawerLocation] = useState('');
  const [condition, setCondition] = useState<Condition>('GOOD');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (editingItem) {
        setItemId(editingItem.item_id);
        setName(editingItem.name);
        setCategory(editingItem.category);
        setStockQty(String(editingItem.stock_qty));
        setMinStock(String(editingItem.min_stock));
        setDrawerLocation(editingItem.drawer_location);
        setCondition(editingItem.condition);
      } else {
        setItemId('');
        setName('');
        setCategory('MICROCONTROLLER');
        setStockQty('1');
        setMinStock('5');
        setDrawerLocation('');
        setCondition('NEW');
      }
      setPhotoFile(null);
      setFormError(null);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, editingItem]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const parsedStock = Number(stockQty);
    const parsedMin = Number(minStock);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setFormError('Jumlah stok harus berupa angka bulat >= 0.');
      return;
    }
    if (!Number.isInteger(parsedMin) || parsedMin < 0) {
      setFormError('Minimum stok harus berupa angka bulat >= 0.');
      return;
    }

    try {
      if (isEdit && editingItem) {
        await onUpdate(
          editingItem.item_id,
          {
            name: name.trim(),
            category,
            stock_qty: parsedStock,
            min_stock: parsedMin,
            drawer_location: drawerLocation.trim(),
            condition,
          },
          photoFile,
        );
      } else {
        await onCreate(
          {
            item_id: itemId.trim(),
            name: name.trim(),
            category,
            stock_qty: parsedStock,
            min_stock: parsedMin,
            drawer_location: drawerLocation.trim(),
            condition,
          },
          photoFile,
        );
      }
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data komponen');
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="component-form-title"
      className="modal-dialog"
      onClose={onClose}
    >
      <div className="modal-header">
        <h1 id="component-form-title" className="modal-title">
          {isEdit ? `Edit komponen ${editingItem?.item_id}` : 'Tambah komponen baru'}
        </h1>
        <button
          type="button"
          className="btn-icon"
          aria-label="Tutup dialog"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <form className="modal-body" onSubmit={handleSubmit}>
        {formError && (
          <div className="alert alert--error" role="alert">
            {formError}
          </div>
        )}

        <div className="form-grid">
          <div className="field">
            <label htmlFor="item-id">Kode item</label>
            <span id="item-id-hint" className="hint">
              Contoh: CMP-001
            </span>
            <input
              id="item-id"
              type="text"
              className="control"
              value={itemId}
              disabled={isEdit}
              required
              autoFocus={!isEdit}
              aria-describedby="item-id-hint"
              onChange={(e) => setItemId(e.target.value)}
            />
            <div className="error-msg">Kode item wajib diisi.</div>
          </div>

          <div className="field">
            <label htmlFor="drawer-location">Lokasi laci</label>
            <span id="drawer-hint" className="hint">
              Contoh: RAK-A2
            </span>
            <input
              id="drawer-location"
              type="text"
              className="control"
              value={drawerLocation}
              required
              aria-describedby="drawer-hint"
              onChange={(e) => setDrawerLocation(e.target.value)}
            />
            <div className="error-msg">Lokasi laci wajib diisi.</div>
          </div>
        </div>

        <div className="field">
          <label htmlFor="item-name">Nama komponen</label>
          <input
            id="item-name"
            type="text"
            className="control"
            value={name}
            required
            autoFocus={isEdit}
            placeholder="Misalnya: STM32F401 Blackpill"
            onChange={(e) => setName(e.target.value)}
          />
          <div className="error-msg">Nama komponen wajib diisi.</div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="item-category">Kategori</label>
            <select
              id="item-category"
              className="control"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="item-condition">Kondisi fisik</label>
            <select
              id="item-condition"
              className="control"
              value={condition}
              onChange={(e) => setCondition(e.target.value as Condition)}
            >
              {CONDITION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="stock-qty">Stok saat ini</label>
            <input
              id="stock-qty"
              type="number"
              min={0}
              step={1}
              className="control"
              value={stockQty}
              required
              onChange={(e) => setStockQty(e.target.value)}
            />
            <div className="error-msg">Stok harus bernilai 0 atau lebih.</div>
          </div>

          <div className="field">
            <label htmlFor="min-stock">Batas minimum stok</label>
            <input
              id="min-stock"
              type="number"
              min={0}
              step={1}
              className="control"
              value={minStock}
              required
              onChange={(e) => setMinStock(e.target.value)}
            />
            <div className="error-msg">Batas minimum harus 0 atau lebih.</div>
          </div>
        </div>

        <div className="field">
          <label htmlFor="item-photo">Foto komponen (opsional)</label>
          <span id="photo-hint" className="hint">
            Format JPG, PNG, atau WEBP untuk diunggah ke Amazon S3.
          </span>
          <input
            id="item-photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="control control--file"
            aria-describedby="photo-hint"
            onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
          />
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn--secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Batal
          </button>
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? 'Menyimpan...' : isEdit ? 'Simpan perubahan' : 'Tambah komponen'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
