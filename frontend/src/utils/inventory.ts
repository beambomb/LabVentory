import type { Category, ComponentItem, Condition, InventoryFilter } from '../types/component';

export const CATEGORY_OPTIONS: { value: Category; label: string }[] = [
  { value: 'MICROCONTROLLER', label: 'Microcontroller' },
  { value: 'SENSOR', label: 'Sensor' },
  { value: 'CABLE', label: 'Cable' },
  { value: 'PASSIVE', label: 'Passive' },
];

export const CONDITION_OPTIONS: { value: Condition; label: string }[] = [
  { value: 'NEW', label: 'New' },
  { value: 'GOOD', label: 'Good' },
  { value: 'DEFECTIVE', label: 'Defective' },
];

export function isLowStock(item: Pick<ComponentItem, 'stock_qty' | 'min_stock'>): boolean {
  return item.stock_qty <= item.min_stock;
}

export function formatUpdatedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function filterComponents(items: ComponentItem[], filter: InventoryFilter): ComponentItem[] {
  const query = filter.search.trim().toLowerCase();

  return items.filter((item) => {
    if (filter.category !== 'ALL' && item.category !== filter.category) {
      return false;
    }
    if (filter.lowStockOnly && !isLowStock(item)) {
      return false;
    }
    if (query) {
      const haystack = `${item.item_id} ${item.name} ${item.drawer_location}`.toLowerCase();
      return haystack.includes(query);
    }
    return true;
  });
}

export interface InventoryStats {
  totalItems: number;
  totalUnits: number;
  lowStockCount: number;
  defectiveCount: number;
}

export function computeStats(items: ComponentItem[]): InventoryStats {
  let totalUnits = 0;
  let lowStockCount = 0;
  let defectiveCount = 0;

  for (const item of items) {
    totalUnits += item.stock_qty;
    if (isLowStock(item)) {
      lowStockCount += 1;
    }
    if (item.condition === 'DEFECTIVE') {
      defectiveCount += 1;
    }
  }

  return {
    totalItems: items.length,
    totalUnits,
    lowStockCount,
    defectiveCount,
  };
}
