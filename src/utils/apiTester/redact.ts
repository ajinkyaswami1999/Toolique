/**
 * Secret redaction for the API Tester: request history and saved collections
 * are persisted to localStorage, so credentials must be stripped first.
 */

export const REDACTED = '[redacted]';

/** Header / parameter / JSON key names that carry credentials. */
const SENSITIVE_NAME_RE =
  /^(authorization|proxy-authorization|cookie|set-cookie|x-api-key|api[-_]?key|apikey|x-auth-token|x-access-token|x-csrf-token|x-xsrf-token|access[-_]?token|refresh[-_]?token|id[-_]?token|token|secret|client[-_]?secret|password|passwd|pwd|passphrase|private[-_]?key|session|sessionid|sig|signature|auth)$/i;

export function isSensitiveName(name: string): boolean {
  const n = name.trim();
  return SENSITIVE_NAME_RE.test(n) || /(token|secret|password|api[-_]?key)/i.test(n);
}

interface KeyValueLike {
  key: string;
  value: string;
}

function redactRows<T extends KeyValueLike>(rows: T[] | undefined): T[] | undefined {
  return rows?.map((r) => (r.key && isSensitiveName(r.key) && r.value ? { ...r, value: REDACTED } : r));
}

/** Redact sensitive query-parameter values (and userinfo) in a URL string; tolerates {{vars}} and invalid URLs. */
export function redactUrl(url: string): string {
  if (!url) return url;
  try {
    const u = new URL(url);
    let changed = false;
    if (u.username || u.password) {
      u.username = '';
      u.password = '';
      changed = true;
    }
    u.searchParams.forEach((v, k) => {
      if (v && isSensitiveName(k)) {
        u.searchParams.set(k, REDACTED);
        changed = true;
      }
    });
    return changed ? u.toString() : url;
  } catch {
    return url.replace(/([?&])([^=&#]+)=([^&#]*)/g, (m, sep: string, k: string, v: string) =>
      v && isSensitiveName(decodeURIComponentSafe(k)) ? `${sep}${k}=${REDACTED}` : m
    );
  }
}

function decodeURIComponentSafe(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function redactJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactJsonValue);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = isSensitiveName(k) && (typeof v === 'string' || typeof v === 'number') ? REDACTED : redactJsonValue(v);
    }
    return out;
  }
  return value;
}

/** Redact sensitive keys in a JSON body; non-JSON text is returned unchanged. */
export function redactJsonText(text: string | undefined): string | undefined {
  if (!text || !text.trim()) return text;
  try {
    return JSON.stringify(redactJsonValue(JSON.parse(text)), null, 2);
  } catch {
    return text;
  }
}

export interface RedactableRequest {
  url?: string;
  headers?: KeyValueLike[];
  queryParams?: KeyValueLike[];
  bodyFormData?: KeyValueLike[];
  bodyUrlEncoded?: KeyValueLike[];
  bodyJson?: string;
  bodyGraphQLVars?: string;
  authBearer?: string;
  authBasicPass?: string;
  authApiKeyValue?: string;
}

/** Return a copy of a request config that is safe to persist (credentials replaced by "[redacted]"). */
export function redactRequest<T extends RedactableRequest>(req: T): T {
  const out: T = { ...req };
  if (out.url !== undefined) out.url = redactUrl(out.url);
  if (out.headers) out.headers = redactRows(out.headers);
  if (out.queryParams) out.queryParams = redactRows(out.queryParams);
  if (out.bodyFormData) out.bodyFormData = redactRows(out.bodyFormData);
  if (out.bodyUrlEncoded) out.bodyUrlEncoded = redactRows(out.bodyUrlEncoded);
  if (out.bodyJson !== undefined) out.bodyJson = redactJsonText(out.bodyJson);
  if (out.bodyGraphQLVars !== undefined) out.bodyGraphQLVars = redactJsonText(out.bodyGraphQLVars);
  if (out.authBearer) out.authBearer = '';
  if (out.authBasicPass) out.authBasicPass = '';
  if (out.authApiKeyValue) out.authApiKeyValue = '';
  return out;
}

/** Names of credentials a request would send (used to warn before relaying through a third-party proxy). */
export function listOutgoingSecrets(headers: Record<string, string>, url: string): string[] {
  const found = Object.keys(headers).filter((h) => headers[h] && isSensitiveName(h));
  try {
    const u = new URL(url);
    u.searchParams.forEach((v, k) => {
      if (v && isSensitiveName(k)) found.push(`?${k}=`);
    });
    if (u.username || u.password) found.push('URL credentials');
  } catch {
    /* not a valid URL: nothing to inspect */
  }
  return found;
}
