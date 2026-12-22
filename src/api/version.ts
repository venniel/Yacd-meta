import { getURLAndInit } from '~/misc/request-helper';
import { ClashAPIConfig } from '~/types';

/** VersionData is GET /version reduced to what the UI needs. `version` is absent when the request failed. */
export type VersionData = {
  version?: string;
  core: 'mihomo' | 'sing-box' | 'concord';
};

/**
 * toVersionData classifies a raw /version body. sing-box's clash API answers
 * `{ version: "sing-box …", premium: true, meta: true }`; mihomo and concord never set `premium`.
 * Concord's root endpoint answers `{"hello":"concord"}`, so an optional hello value separates it
 * from mihomo. Any other body, including `{}`, is treated as mihomo.
 */
export function toVersionData(
  raw: { version?: string; premium?: boolean },
  hello?: string,
): VersionData {
  if (raw.premium === true) {
    return { version: raw.version, core: 'sing-box' };
  }
  return { version: raw.version, core: hello === 'concord' ? 'concord' : 'mihomo' };
}

async function fetchCoreHello(url: string, init: RequestInit): Promise<string | undefined> {
  try {
    const res = await fetch(url + '/', init);
    if (!res.ok) return undefined;
    const data: { hello?: unknown } = await res.json();
    return typeof data.hello === 'string' ? data.hello : undefined;
  } catch {
    return undefined;
  }
}

/** Raw GET /version, for callers that need the status and error body rather than a fallback. */
export function requestVersion(apiConfig: ClashAPIConfig, signal?: AbortSignal) {
  const { url, init } = getURLAndInit(apiConfig);
  return fetch(url + '/version', { ...init, signal });
}

export async function fetchVersion(
  endpoint: string,
  apiConfig: ClashAPIConfig,
): Promise<VersionData> {
  let json: { version?: string; premium?: boolean } = {};
  const { url, init } = getURLAndInit(apiConfig);
  try {
    const res = await fetch(url + endpoint, init);
    if (res.ok) {
      json = await res.json();
    }
  } catch (err) {
    // log and ignore

    console.log(`failed to fetch ${endpoint}`, err);
  }
  const hello = json.premium === true ? undefined : await fetchCoreHello(url, init);
  return toVersionData(json, hello);
}
