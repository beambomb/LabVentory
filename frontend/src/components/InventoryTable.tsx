import type { ComponentItem } from '../types/component';
import { formatUpdatedAt, isLowStock } from '../utils/inventory';

interface InventoryTableProps {
  items: ComponentItem[];
  loading: boolean;
  onEdit: (item: ComponentItem) => void;
  onDelete: (item: ComponentItem) => void;
}

export function InventoryTable({ items, loading, onEdit, onDelete }: InventoryTableProps) {
  if (loading) {
    return (
      <div className="panel empty-state" role="status" aria-live="polite">
        Memuat daftar komponen dari server...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="panel empty-state">
        <p>Belum ada komponen yang sesuai dengan filter saat ini.</p>
      </div>
    );
  }

  return (
    <div className="panel table-panel">
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="inventory-table-caption"
        className="table-wrapper"
      >
        <table className="inventory-table">
          <caption id="inventory-table-caption" className="visually-hidden">
            Daftar inventaris komponen laboratorium hardware dan IoT
          </caption>
          <thead>
            <tr>
              <th scope="col">Kode</th>
              <th scope="col">Komponen</th>
              <th scope="col">Kategori</th>
              <th scope="col">Stok</th>
              <th scope="col">Lokasi laci</th>
              <th scope="col">Kondisi</th>
              <th scope="col">Diperbarui</th>
              <th scope="col" className="col-actions">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const lowStock = isLowStock(item);
              return (
                <tr key={item.item_id} className={lowStock ? 'row-low-stock' : ''}>
                  <th scope="row" className="cell-id">
                    <code>{item.item_id}</code>
                  </th>
                  <td>
                    <div className="item-cell">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="item-thumb"
                          loading="lazy"
                        />
                      ) : (
                        <div className="item-thumb item-thumb--empty" aria-hidden="true">
                          --
                        </div>
                      )}
                      <span className="item-name">{item.name}</span>
                    </div>
                  </td>
                  <td>
                    <span className="badge badge--neutral">{item.category}</span>
                  </td>
                  <td>
                    <div className="stock-cell">
                      <strong className="stock-qty">{item.stock_qty}</strong>
                      <span className="stock-min">/ min {item.min_stock}</span>
                      {lowStock && (
                        <span className="badge badge--warn">Restock</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <code className="rack-code">{item.drawer_location}</code>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        item.condition === 'DEFECTIVE'
                          ? 'badge--danger'
                          : item.condition === 'NEW'
                            ? 'badge--info'
                            : 'badge--ok'
                      }`}
                    >
                      {item.condition}
                    </span>
                  </td>
                  <td className="cell-muted">{formatUpdatedAt(item.updated_at)}</td>
                  <td className="col-actions">
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => onEdit(item)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn--danger-outline btn--sm"
                        onClick={() => onDelete(item)}
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
