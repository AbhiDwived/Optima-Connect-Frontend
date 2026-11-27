import { NextRequest } from 'next/server';

export function getProxyHeaders(
  request: NextRequest,
  additionalHeaders: Record<string, string> = {}
): Record<string, string> {
  const headers: Record<string, string> = {
    ...additionalHeaders,
  };

  const cookie = request.headers.get('cookie');
  if (cookie) {
    headers['cookie'] = cookie;
  }

  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization');
  if (
    authHeader &&
    !authHeader.includes('cookie-session') &&
    !authHeader.includes('undefined') &&
    !authHeader.includes('null')
  ) {
    headers['authorization'] = authHeader;
  } else {
    let tokenFromCookie: string | undefined;
    if (request.cookies) {
      tokenFromCookie =
        request.cookies.get('__Host-ig_access')?.value ||
        request.cookies.get('ig_access')?.value ||
        request.cookies.get('token')?.value ||
        request.cookies.get('accessToken')?.value ||
        request.cookies.get('ig_token')?.value;
    }
    if (!tokenFromCookie && cookie) {
      const match = cookie.match(/(?:^|;\s*)(?:__Host-ig_access|ig_access|token|accessToken|ig_token)=([^;]+)/);
      if (match) {
        tokenFromCookie = decodeURIComponent(match[1]);
      }
    }
    if (
      tokenFromCookie &&
      tokenFromCookie !== 'cookie-session' &&
      tokenFromCookie !== 'undefined' &&
      tokenFromCookie !== 'null'
    ) {
      headers['authorization'] = `Bearer ${tokenFromCookie}`;
    }
  }

  let csrf: string | null | undefined = request.headers.get('x-csrf-token') || request.headers.get('X-CSRF-Token');
  if (!csrf && request.cookies) {
    csrf = request.cookies.get('ig_csrf')?.value || request.cookies.get('csrf_token')?.value;
  }
  if (!csrf && cookie) {
    const match = cookie.match(/(?:^|;\s*)(?:ig_csrf|csrf_token)=([^;]+)/);
    if (match) {
      csrf = decodeURIComponent(match[1]);
    }
  }

  if (csrf) {
    headers['x-csrf-token'] = csrf;
  }

  return headers;
}

