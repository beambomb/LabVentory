import type { InventoryStats } from '../utils/inventory';

interface StatsBarProps {
  stats: InventoryStats;
}

export function StatsBar({ stats }: StatsBarProps) {
  return (
    <section className="stats-grid" aria-label="Ringkasan inventaris">
      <article className="stat-card">
        <span className="stat-label">Total jenis komponen</span>
        <strong className="stat-value">{stats.totalItems}</strong>
      </article>
      <article className="stat-card">
        <span className="stat-label">Total unit fisik</span>
        <strong className="stat-value">{stats.totalUnits}</strong>
      </article>
      <article className={`stat-card ${stats.lowStockCount > 0 ? 'stat-card--warn' : ''}`}>
        <span className="stat-label">Stok menipis</span>
        <strong className="stat-value">{stats.lowStockCount}</strong>
      </article>
      <article className="stat-card">
        <span className="stat-label">Kondisi rusak</span>
        <strong className="stat-value">{stats.defectiveCount}</strong>
      </article>
    </section>
  );
}
