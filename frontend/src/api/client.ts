import type {
  ComponentItem,
  CreateComponentPayload,
  ListComponentsResponse,
  UpdateComponentPayload,
  UploadURLResponse,
} from '../types/component';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new ApiError(
      data?.error || `Permintaan gagal (${response.status})`,
      response.status,
      data?.code,
    );
  }

  return data as T;
}

export const inventoryApi = {
  getBaseUrl(): string {
    return BASE_URL;
  },

  async list(): Promise<ComponentItem[]> {
    const res = await request<ListComponentsResponse>('/items');
    return res.items ?? [];
  },

  async getById(id: string): Promise<ComponentItem> {
    return request<ComponentItem>(`/items/${encodeURIComponent(id)}`);
  },

  async create(payload: CreateComponentPayload): Promise<ComponentItem> {
    return request<ComponentItem>('/items', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async update(id: string, payload: UpdateComponentPayload): Promise<ComponentItem> {
    return request<ComponentItem>(`/items/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async remove(id: string): Promise<void> {
    await request(`/items/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async requestUploadUrl(id: string, filename: string, contentType: string): Promise<UploadURLResponse> {
    return request<UploadURLResponse>(`/items/${encodeURIComponent(id)}/upload-url`, {
      method: 'POST',
      body: JSON.stringify({ filename, content_type: contentType }),
    });
  },

  async uploadToS3(uploadUrl: string, file: File): Promise<void> {
    const res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': file.type,
      },
      body: file,
    });
    if (!res.ok) {
      throw new ApiError(`Gagal mengunggah foto ke S3 (${res.status})`, res.status);
    }
  },
};
