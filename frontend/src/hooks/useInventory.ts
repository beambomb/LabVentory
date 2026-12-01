import { useCallback, useEffect, useMemo, useState } from 'react';
import { inventoryApi } from '../api/client';
import type {
  ComponentItem,
  CreateComponentPayload,
  InventoryFilter,
  UpdateComponentPayload,
} from '../types/component';
import { computeStats, filterComponents } from '../utils/inventory';

const INITIAL_FILTER: InventoryFilter = {
  search: '',
  category: 'ALL',
  lowStockOnly: false,
};

export function useInventory() {
  const [items, setItems] = useState<ComponentItem[]>([]);
  const [filter, setFilter] = useState<InventoryFilter>(INITIAL_FILTER);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await inventoryApi.list();
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat inventaris');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filteredItems = useMemo(() => filterComponents(items, filter), [items, filter]);
  const stats = useMemo(() => computeStats(items), [items]);

  const uploadPhotoIfNeeded = async (itemId: string, file: File | null): Promise<string | undefined> => {
    if (!file) return undefined;
    const presign = await inventoryApi.requestUploadUrl(itemId, file.name, file.type);
    await inventoryApi.uploadToS3(presign.upload_url, file);
    return presign.image_key;
  };

  const createItem = useCallback(
    async (payload: CreateComponentPayload, photoFile: File | null) => {
      setSubmitting(true);
      setError(null);
      try {
        await inventoryApi.create(payload);
        if (photoFile) {
          const imageKey = await uploadPhotoIfNeeded(payload.item_id, photoFile);
          if (imageKey) {
            await inventoryApi.update(payload.item_id, { image_key: imageKey });
          }
        }
        await refresh();
        setNotice(`Komponen ${payload.item_id} berhasil ditambahkan.`);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal menambahkan komponen';
        setError(message);
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [refresh],
  );

  const updateItem = useCallback(
    async (id: string, payload: UpdateComponentPayload, photoFile: File | null) => {
      setSubmitting(true);
      setError(null);
      try {
        const imageKey = await uploadPhotoIfNeeded(id, photoFile);
        const nextPayload: UpdateComponentPayload = imageKey ? { ...payload, image_key: imageKey } : payload;
        await inventoryApi.update(id, nextPayload);
        await refresh();
        setNotice(`Komponen ${id} berhasil diperbarui.`);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal memperbarui komponen';
        setError(message);
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [refresh],
  );

  const deleteItem = useCallback(
    async (id: string) => {
      setSubmitting(true);
      setError(null);
      try {
        await inventoryApi.remove(id);
        setItems((prev) => prev.filter((item) => item.item_id !== id));
        setNotice(`Komponen ${id} berhasil dihapus.`);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal menghapus komponen';
        setError(message);
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [],
  );

  return {
    items,
    filteredItems,
    stats,
    filter,
    setFilter,
    loading,
    submitting,
    error,
    setError,
    notice,
    refresh,
    createItem,
    updateItem,
    deleteItem,
  };
}
