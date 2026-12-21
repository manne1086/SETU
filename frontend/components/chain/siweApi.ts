const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

/** Set NEXT_PUBLIC_SIWE_MOCK=true until the backend SIWE endpoints exist. */
export const SIWE_MOCK = process.env.NEXT_PUBLIC_SIWE_MOCK === 'true';

export interface VerifyResponse {
  token: string;
  address: string;
  role: string;
  scope: string;
}

async function post<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.detail || `Sign-in failed (${res.status})`);
  }
  return res.json();
}

export async function getNonce(): Promise<string> {
  if (SIWE_MOCK) return crypto.randomUUID().replace(/-/g, '');
  return (await post<{ nonce: string }>('/auth/siwe/nonce')).nonce;
}

export async function verifySignature(
  message: string,
  signature: string,
  address: string,
): Promise<VerifyResponse> {
  if (SIWE_MOCK) {
    // Nothing is checked here: the mock only stands in for the backend during UI work.
    const role = process.env.NEXT_PUBLIC_SIWE_MOCK_ROLE || 'INVESTIGATOR_ROLE';
    return { token: 'mock-token', address, role, scope: `0x${'0'.repeat(64)}` };
  }
  return post<VerifyResponse>('/auth/siwe/verify', { message, signature });
}
