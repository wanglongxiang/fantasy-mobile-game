/* 山河九渡 · 服务层公共能力 */

import { track } from './track.js';

export const ERROR_CODES = {
  NO_BACKEND: 'NO_BACKEND',
  NETWORK: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  UNAUTHORIZED: 'UNAUTHORIZED',
  SERVER: 'SERVER_ERROR',
  BAD_RESPONSE: 'BAD_RESPONSE',
  UNKNOWN: 'UNKNOWN'
};

export class ApiError extends Error {
  constructor(code, message, status, data) {
    super(message || code);
    this.name = 'ApiError';
    this.code = code;
    this.status = status || 0;
    this.data = data;
  }
}

// 后端接入前 baseURL 为空，所有 client 走本地实现。
export const apiConfig = {
  baseURL: '',
  token: '',
  timeout: 8000,
  retries: 1
};

export function configureApi(options = {}) {
  if (typeof options.baseURL === 'string') apiConfig.baseURL = options.baseURL;
  if (typeof options.token === 'string') apiConfig.token = options.token;
  if (typeof options.timeout === 'number') apiConfig.timeout = options.timeout;
  if (typeof options.retries === 'number') apiConfig.retries = options.retries;
}

export function isBackendEnabled() {
  return !!apiConfig.baseURL;
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function authHeaders(extra) {
  const headers = { 'Content-Type': 'application/json', ...extra };
  if (apiConfig.token) headers.Authorization = 'Bearer ' + apiConfig.token;
  return headers;
}

/**
 * 统一请求入口：baseURL、token 注入、错误码、超时、重试、埋点都在这里。
 * 后端未接入时抛 NO_BACKEND，由各 client 降级到本地实现。
 */
export async function request(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers,
    event = 'request',
    timeout = apiConfig.timeout,
    retries = apiConfig.retries
  } = options;

  if (!isBackendEnabled()) {
    track('api_fallback', { event, path, reason: ERROR_CODES.NO_BACKEND });
    throw new ApiError(ERROR_CODES.NO_BACKEND, '后端未接入，使用本地实现');
  }

  const url = apiConfig.baseURL.replace(/\/+$/, '') + path;
  let lastError = new ApiError(ERROR_CODES.UNKNOWN, '请求失败');

  for (let attempt = 0; attempt <= retries; attempt++) {
    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const res = await fetch(url, {
        method,
        headers: authHeaders(headers),
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal
      });
      clearTimeout(timer);
      track('api_request', { event, path, method, status: res.status, ms: Date.now() - started });
      if (res.status === 401) {
        throw new ApiError(ERROR_CODES.UNAUTHORIZED, '登录状态失效', res.status);
      }
      if (!res.ok) {
        throw new ApiError(ERROR_CODES.SERVER, '服务异常 ' + res.status, res.status);
      }
      if (res.status === 204) return null;
      try {
        return await res.json();
      } catch (e) {
        throw new ApiError(ERROR_CODES.BAD_RESPONSE, '响应格式异常', res.status);
      }
    } catch (e) {
      clearTimeout(timer);
      lastError = e instanceof ApiError
        ? e
        : new ApiError(
            e && e.name === 'AbortError' ? ERROR_CODES.TIMEOUT : ERROR_CODES.NETWORK,
            e && e.message ? e.message : '网络异常'
          );
      track('api_error', { event, path, method, code: lastError.code, attempt, ms: Date.now() - started });
      if (attempt < retries) await delay(300 * (attempt + 1));
    }
  }
  throw lastError;
}
