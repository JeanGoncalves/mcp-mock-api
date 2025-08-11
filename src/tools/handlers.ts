import type { ZodSchema } from 'zod'
import { helloInputSchema, searchProfessionalsSchema } from './schemas'
import { textResponse } from '../lib/response'
import { buildUrl, ensureFetch, jsonText, requestJson } from '../lib/http'

function safeParseOrError<T>(schema: ZodSchema<T>, args: unknown, tool: string) {
  const parsed = schema.safeParse(args)
  if (!parsed.success) return { error: textResponse(`Argumentos inválidos para ${tool}: ${parsed.error.message}`) }
  return { data: parsed.data }
}

export async function handleHello(args: unknown) {
  const parsed = safeParseOrError(helloInputSchema, args, 'hello')
  if ('error' in parsed) return parsed.error
  const { name } = parsed.data
  return textResponse(`Olá, ${name}! MCP está rodando.`)
}

export async function handleSearchProfessionals(args: unknown) {
  const parsed = safeParseOrError(searchProfessionalsSchema, args, 'search_professionals')
  if ('error' in parsed) return parsed.error
  const { service, city, minRating, maxPrice, sort } = parsed.data
  const url = buildUrl('/professionals', { service, city, minRating, maxPrice, sort })
  try {
    const f = await ensureFetch()
    const resp = await f(url.toString())
    if (!(resp as any)?.ok) return textResponse(`Erro HTTP ${(resp as any)?.status} ao consultar ${url}`)
    const text = await jsonText(resp as any)
    return textResponse(text)
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    return textResponse(`Falha ao chamar mock-api: ${msg}`)
  }
}

export async function handleCreateProfessional(args: unknown) {
  const resp = await requestJson('POST', '/professionals', args)
  const text = await jsonText(resp as any)
  return textResponse(text)
}

export async function handleUpdateProfessional(args: any) {
  const { id, ...rest } = args || {}
  const f = await ensureFetch()
  const url = buildUrl(`/professionals/${id}`)
  try {
    const resp = await f(url.toString(), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rest) } as any)
    if ((resp as any).status === 404) return textResponse('Profissional não encontrado')
    const text = await jsonText(resp as any)
    return textResponse(text)
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    return textResponse(`Falha ao atualizar profissional: ${msg}`)
  }
}

export async function handleDeleteProfessional(args: any) {
  const { id } = args || {}
  const f = await ensureFetch()
  const url = buildUrl(`/professionals/${id}`)
  try {
    const resp = await f(url.toString(), { method: 'DELETE' } as any)
    if ((resp as any).status === 204) return textResponse('OK')
    const text = await (resp as any).text()
    return textResponse(text)
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    return textResponse(`Falha ao remover profissional: ${msg}`)
  }
}


