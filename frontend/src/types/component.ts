export type Category = 'MICROCONTROLLER' | 'SENSOR' | 'CABLE' | 'PASSIVE';

export type Condition = 'NEW' | 'GOOD' | 'DEFECTIVE';

export interface ComponentItem {
  item_id: string;
  name: string;
  category: Category;
  stock_qty: number;
  min_stock: number;
  drawer_location: string;
  condition: Condition;
  image_key?: string;
  image_url?: string;
  updated_at: string;
}

export interface CreateComponentPayload {
  item_id: string;
  name: string;
  category: Category;
  stock_qty: number;
  min_stock: number;
  drawer_location: string;
  condition: Condition;
  image_key?: string;
}

export interface UpdateComponentPayload {
  name?: string;
  category?: Category;
  stock_qty?: number;
  min_stock?: number;
  drawer_location?: string;
  condition?: Condition;
  image_key?: string;
}

export interface UploadURLResponse {
  upload_url: string;
  image_key: string;
  expires_in: number;
}

export interface ListComponentsResponse {
  items: ComponentItem[];
  count: number;
}

export interface InventoryFilter {
  search: string;
  category: Category | 'ALL';
  lowStockOnly: boolean;
}
