/**
 * QuarryBooks Application A — Typed API HTTP Client
 * Secure REST communication with on-premises NestJS server
 */

export interface ApiRequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public errors?: string[]
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

class ApiClient {
  private baseUrl =
    (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_URL) ||
    (typeof window !== 'undefined' &&
    (window.location?.hostname === 'localhost' || window.location?.hostname === '127.0.0.1')
      ? 'http://localhost:4000/api'
      : 'https://jq-a1.onrender.com/api');
  private readyPromise: Promise<void>;

  constructor() {
    if (typeof window !== 'undefined' && (window as any).electronAPI?.getApiUrl) {
      this.readyPromise = (window as any).electronAPI
        .getApiUrl()
        .then((url: string) => {
          if (url) {
            this.setBaseUrl(url);
          }
        })
        .catch(() => {});
    } else {
      this.readyPromise = Promise.resolve();
    }
  }

  setBaseUrl(url: string) {
    this.baseUrl = url.replace(/\/+$/, '') + (url.endsWith('/api') ? '' : '/api');
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  private getToken(): string | null {
    try {
      return sessionStorage.getItem('qb_auth_token');
    } catch {
      return null;
    }
  }

  setToken(token: string) {
    try {
      sessionStorage.setItem('qb_auth_token', token);
    } catch (e) {
      console.error('Failed to store auth token:', e);
    }
  }

  clearToken() {
    try {
      sessionStorage.removeItem('qb_auth_token');
    } catch (e) {
      console.error('Failed to clear auth token:', e);
    }
  }

  async request<T>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> {
    await this.readyPromise;
    const { params, headers, ...customConfig } = options;

    const cleanEndpoint = endpoint.replace(/^\/+/, '').replace(/^api\//, '');
    let url = `${this.baseUrl}/${cleanEndpoint}`;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          searchParams.append(key, String(val));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        url += (url.includes('?') ? '&' : '?') + queryString;
      }
    }

    const defaultHeaders: Record<string, string> = {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    };

    const token = this.getToken();
    if (token) {
      defaultHeaders['Authorization'] = `Bearer ${token}`;
    }

    let response: Response;
    try {
      response = await fetch(url, {
        ...customConfig,
        headers: {
          ...defaultHeaders,
          ...(headers as Record<string, string>)
        }
      });
    } catch (networkErr: any) {
      throw new ApiError(
        0,
        `LAN Server Connection Failed (${this.baseUrl}): Please ensure QuarryBooks API is started.`
      );
    }

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status} ${response.statusText}`;
      let errors: string[] | undefined;

      try {
        const errorData = await response.json();
        if (Array.isArray(errorData.message)) {
          errorMessage = errorData.message.join(', ');
          errors = errorData.message;
        } else if (errorData.message) {
          errorMessage = errorData.message;
        }
      } catch {
        // Fallback to status text if response is not JSON
      }

      throw new ApiError(response.status, errorMessage, errors);
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    // Check content type for CSV/blob
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/csv')) {
      const text = await response.text();
      return text as unknown as T;
    }

    return response.json();
  }

  get<T>(endpoint: string, params?: Record<string, any>, options?: ApiRequestOptions): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET', params, ...options });
  }

  post<T>(endpoint: string, data?: any, options?: ApiRequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
      ...options
    });
  }

  put<T>(endpoint: string, data?: any, options?: ApiRequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
      ...options
    });
  }

  patch<T>(endpoint: string, data?: any, options?: ApiRequestOptions): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
      ...options
    });
  }

  delete<T>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE', ...options });
  }
}

export const apiClient = new ApiClient();
