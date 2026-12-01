import type { Category, InventoryFilter } from '../types/component';
import { CATEGORY_OPTIONS } from '../utils/inventory';

interface FilterBarProps {
  filter: InventoryFilter;
  onChange: (next: InventoryFilter) => void;
  onAddClick: () => void;
}

export function FilterBar({ filter, onChange, onAddClick }: FilterBarProps) {
  return (
    <div className="toolbar">
      <div className="toolbar-filters">
        <div className="search-field">
          <label htmlFor="inventory-search" className="visually-hidden">
            Cari komponen
          </label>
          <input
            id="inventory-search"
            type="search"
            className="control"
            placeholder="Cari kode, nama komponen, atau lokasi rak..."
            value={filter.search}
            onChange={(e) => onChange({ ...filter, search: e.target.value })}
          />
        </div>

        <div>
          <label htmlFor="category-filter" className="visually-hidden">
            Filter kategori
          </label>
          <select
            id="category-filter"
            className="control"
            value={filter.category}
            onChange={(e) =>
              onChange({ ...filter, category: e.target.value as Category | 'ALL' })
            }
          >
            <option value="ALL">Semua kategori</option>
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <label className="checkbox-chip">
          <input
            type="checkbox"
            checked={filter.lowStockOnly}
            onChange={(e) => onChange({ ...filter, lowStockOnly: e.target.checked })}
          />
          <span>Stok menipis saja</span>
        </label>
      </div>

      <button type="button" className="btn btn--primary" onClick={onAddClick}>
        + Tambah komponen
      </button>
    </div>
  );
}
