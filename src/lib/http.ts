import { getBaseUrl } from '../config/env'

export async function ensureFetch(): Promise<typeof fetch> {
  const g: any = globalThis as any
  if (g.fetch) return g.fetch as typeof fetch
  const mod = await import('node-fetch')
  return (mod.default as unknown) as typeof fetch
}

export function buildUrl(path: string, query?: Record<string, string | number | undefined>): URL {
  const url = new URL(path, getBaseUrl())
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value))
    }
  }
  return url
}

export async function requestJson(method: string, path: string, body?: unknown) {
  const f = await ensureFetch()
  const resp = await f(buildUrl(path).toString(), {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  } as any)
  return resp
}

export async function jsonText(resp: Response): Promise<string> {
  try {
    const data = await (resp as any).json()
    return typeof data === 'string' ? data : JSON.stringify(data, null, 2)
  } catch {
    return await (resp as any).text()
  }
}


