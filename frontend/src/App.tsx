import { useState } from 'react';
import { ComponentFormDialog } from './components/ComponentFormDialog';
import { DeleteConfirmDialog } from './components/DeleteConfirmDialog';
import { FilterBar } from './components/FilterBar';
import { InventoryTable } from './components/InventoryTable';
import { StatsBar } from './components/StatsBar';
import { useInventory } from './hooks/useInventory';
import type { ComponentItem } from './types/component';

export function App() {
  const {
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
  } = useInventory();

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ComponentItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<ComponentItem | null>(null);

  const openCreate = () => {
    setEditingItem(null);
    setFormOpen(true);
  };

  const openEdit = (item: ComponentItem) => {
    setEditingItem(item);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingItem(null);
  };

  const handleConfirmDelete = async (id: string) => {
    await deleteItem(id);
    setDeletingItem(null);
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Lewati ke konten utama
      </a>

      <header className="topbar">
        <div className="container topbar-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              LV
            </span>
            <div className="brand-name">LabVentory</div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => void refresh()}
              disabled={loading}
            >
              Muat ulang
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="container main-workspace">
        <div className="page-header">
          <h1 className="page-title">Daftar Komponen</h1>
        </div>

        {notice && (
          <div className="alert alert--success" role="status" aria-live="polite">
            {notice}
          </div>
        )}

        {error && (
          <div className="alert alert--error" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="btn-icon"
              aria-label="Tutup pesan error"
              onClick={() => setError(null)}
            >
              ×
            </button>
          </div>
        )}

        <StatsBar stats={stats} />

        <FilterBar filter={filter} onChange={setFilter} onAddClick={openCreate} />

        <InventoryTable
          items={filteredItems}
          loading={loading}
          onEdit={openEdit}
          onDelete={setDeletingItem}
        />
      </main>

      <ComponentFormDialog
        open={formOpen}
        editingItem={editingItem}
        submitting={submitting}
        onClose={closeForm}
        onCreate={createItem}
        onUpdate={updateItem}
      />

      <DeleteConfirmDialog
        item={deletingItem}
        submitting={submitting}
        onCancel={() => setDeletingItem(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default App;
