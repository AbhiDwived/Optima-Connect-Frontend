import axios from 'axios';
import { getClientCsrfToken } from '@/app/lib/AuthSessionBootstrap';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

const ALLOWED_UPLOAD_FOLDERS = [
  'images',
  'products',
  'variants',
  'categories',
  'brands',
  'blog',
  'blog-images',
  'blog-content',
  'seller-logos',
  'seller-banners',
  'banner',
  'banners',
  'marketing-content',
  'marketing/geo-ai-screenshots',
  'marketing-backups',
];

const sanitizeFolder = (folder: string): string => {
  const cleaned = (folder || '').trim().replace(/^\/+|\/+$/g, '');

  if (
    !cleaned ||
    cleaned.includes('..') ||
    cleaned.includes('\\') ||
    !/^[a-zA-Z0-9_/-]+$/.test(cleaned) ||
    !ALLOWED_UPLOAD_FOLDERS.includes(cleaned)
  ) {
    throw new Error('Invalid upload folder');
  }

  return cleaned;
};

const resolveCsrfToken = (): string => {
  if (typeof window === 'undefined') return '';
  try {
    const fromBootstrap = getClientCsrfToken();
    if (fromBootstrap) return fromBootstrap;
  } catch {}
  if (typeof document !== 'undefined') {
    const match = document.cookie.match(/(?:^|;\s*)(?:ig_csrf|csrf_token)=([^;]+)/);
    if (match) return decodeURIComponent(match[1]);
  }
  return '';
};

const resolveAuthHeaders = (explicitToken?: string): Record<string, string> => {
  const headers: Record<string, string> = {};
  const effectiveToken =
    (explicitToken && explicitToken !== 'cookie-session' ? explicitToken : null) ||
    (typeof window !== 'undefined'
      ? localStorage.getItem('accessToken') || localStorage.getItem('token')
      : null);

  if (effectiveToken && effectiveToken !== 'cookie-session') {
    headers['Authorization'] = `Bearer ${effectiveToken}`;
  }

  const csrf = resolveCsrfToken();
  if (csrf) {
    headers['X-CSRF-Token'] = decodeURIComponent(csrf);
  }

  return headers;
};

export const uploadImageToS3 = async (
  file: File,
  folder: string = 'images',
  token?: string
): Promise<string> => {
  const safeFolder = sanitizeFolder(folder);

  const formData = new FormData();
  formData.append('image', file);
  formData.append('folder', safeFolder);

  try {
    const authHeaders = resolveAuthHeaders(token);
    const response = await axios.post(
      `${API_BASE_URL}/upload/single`,
      formData,
      {
        withCredentials: true,
        headers: {
          ...authHeaders,
        },
      }
    );

    if (response.data.success) {
      return response.data.data.imageUrl;
    } else {
      throw new Error(response.data.message || 'Upload failed');
    }
  } catch (error: any) {
    console.error('Upload error:', error);
    throw new Error(error.response?.data?.message || error.message || 'Failed to upload image');
  }
};

export const uploadMultipleImagesToS3 = async (
  files: File[],
  folder: string = 'images',
  token?: string
): Promise<string[]> => {
  const safeFolder = sanitizeFolder(folder);

  const formData = new FormData();

  files.forEach((file) => {
    formData.append('images', file);
  });
  formData.append('folder', safeFolder);

  try {
    const authHeaders = resolveAuthHeaders(token);
    const response = await axios.post(
      `${API_BASE_URL}/upload/multiple`,
      formData,
      {
        withCredentials: true,
        headers: {
          ...authHeaders,
        },
      }
    );

    if (response.data.success) {
      return response.data.data.imageUrls;
    } else {
      throw new Error(response.data.message || 'Upload failed');
    }
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Failed to upload images');
  }
};