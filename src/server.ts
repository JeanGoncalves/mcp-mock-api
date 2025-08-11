import { z } from "zod";

async function main() {
  const { Server: MCPServer } = await import("@modelcontextprotocol/sdk/server/index.js");
  const { StdioServerTransport } = await import("@modelcontextprotocol/sdk/server/stdio.js");
  const { ListToolsRequestSchema, CallToolRequestSchema } = await import("@modelcontextprotocol/sdk/types.js");

  const server = new MCPServer({ name: "mcp-mock-api", version: "0.1.0" });
  server.registerCapabilities({ tools: {} });

  // ---------- Utilidades ----------
  const getBaseUrl = (): string => process.env.MOCK_API_BASE_URL || "http://localhost:3001";

  const ensureFetch = async () => {
    const g: any = globalThis as any;
    if (g.fetch) return g.fetch as typeof fetch;
    const mod = await import("node-fetch");
    return (mod.default as unknown) as typeof fetch;
  };

  const textResponse = (text: string) => ({ content: [{ type: "text", text }] });

  const safeParseOrError = <T>(schema: z.ZodSchema<T>, args: unknown, tool: string) => {
    const parsed = schema.safeParse(args);
    if (!parsed.success) {
      return { error: textResponse(`Argumentos inválidos para ${tool}: ${parsed.error.message}`) } as const;
    }
    return { data: parsed.data } as const;
  };

  const buildUrl = (path: string, query?: Record<string, string | number | undefined>) => {
    const url = new URL(path, getBaseUrl());
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
      }
    }
    return url;
  };

  const requestJson = async (method: string, path: string, body?: unknown) => {
    try {
      const f = await ensureFetch();
      const resp = await f(buildUrl(path).toString(), {
        method,
        headers: { "Content-Type": "application/json" },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      } as any);
      return resp;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { ok: false, status: 0, text: async () => `Falha na requisição: ${msg}` } as any;
    }
  };

  const jsonText = async (resp: Response) => {
    try {
      const data = await (resp as any).json();
      return typeof data === "string" ? data : JSON.stringify(data, null, 2);
    } catch {
      return await (resp as any).text();
    }
  };

  // ---------- Schemas ----------
  const helloInputSchema = z.object({ name: z.string().min(1, "informe um nome") });

  const searchProfessionalsSchema = z.object({
    service: z.enum(["beleza", "mecânico", "construção", "limpeza", "outro"]).optional(),
    city: z.string().optional(),
    minRating: z.number().min(0).max(5).optional(),
    maxPrice: z.number().min(0).optional(),
    sort: z.enum(["relevance", "price", "rating"]).optional(),
  });

  // ---------- Definições de ferramentas (descrição + JSON schema público) ----------
  const toolDescriptions = [
    {
      name: "hello",
      description: "Saúda o usuário",
      inputSchema: {
        type: "object",
        properties: {
          name: { type: "string", description: "Nome da pessoa a ser saudada" },
        },
        required: ["name"],
        additionalProperties: false,
      } as const,
    },
    {
      name: "search_professionals",
      description: "Busca profissionais no mock-api filtrando por service, city, minRating, maxPrice e sort",
      inputSchema: {
        type: "object",
        properties: {
          service: { type: "string", enum: ["beleza", "mecânico", "construção", "limpeza", "outro"] },
          city: { type: "string" },
          minRating: { type: "number" },
          maxPrice: { type: "number" },
          sort: { type: "string", enum: ["relevance", "price", "rating"] },
        },
        additionalProperties: false,
      } as const,
    },
    {
      name: "create_professional",
      description: "Cria um novo profissional no mock-api",
      inputSchema: {
        type: "object",
        properties: {
          name: { type: "string" },
          services: { type: "array", items: { type: "string", enum: ["beleza", "mecânico", "construção", "limpeza", "outro"] } },
          basePrice: { type: "number" },
          rating: { type: "number" },
          reviewCount: { type: "number" },
          location: { type: "object", properties: { lat: { type: "number" }, lng: { type: "number" } }, required: ["lat", "lng"], additionalProperties: false },
          city: { type: "string" },
          workingHours: { type: "array", items: { type: "object", properties: { day: { type: "string" }, hours: { type: "string" } }, required: ["day", "hours"], additionalProperties: false } },
          diary: { type: "array", items: { type: "object", properties: { date: { type: "string" }, time: { type: "string" }, status: { type: "string" } }, required: ["date", "time", "status"], additionalProperties: false } },
        },
        required: ["name", "services", "basePrice", "location", "city", "workingHours"],
        additionalProperties: false,
      } as const,
    },
    {
      name: "update_professional",
      description: "Atualiza um profissional por ID",
      inputSchema: {
        type: "object",
        properties: {
          id: { type: "number" },
          name: { type: "string" },
          services: { type: "array", items: { type: "string" } },
          basePrice: { type: "number" },
          rating: { type: "number" },
          reviewCount: { type: "number" },
          location: { type: "object", properties: { lat: { type: "number" }, lng: { type: "number" } }, required: [], additionalProperties: false },
          city: { type: "string" },
          workingHours: { type: "array", items: { type: "object", properties: { day: { type: "string" }, hours: { type: "string" } }, required: [], additionalProperties: false } },
          diary: { type: "array", items: { type: "object", properties: { date: { type: "string" }, time: { type: "string" }, status: { type: "string" } }, required: [], additionalProperties: false } },
        },
        required: ["id"],
        additionalProperties: false,
      } as const,
    },
    {
      name: "delete_professional",
      description: "Remove um profissional por ID",
      inputSchema: {
        type: "object",
        properties: { id: { type: "number" } },
        required: ["id"],
        additionalProperties: false,
      } as const,
    },
  ];

  // ---------- Registro MCP ----------
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: toolDescriptions }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const toolName = request.params?.name as string | undefined;
    const args = (request.params?.arguments ?? {}) as unknown;

    if (!toolName) return textResponse("Ferramenta não informada");

    // Handlers centralizados por ferramenta
    switch (toolName) {
      case "hello": {
        const parsed = safeParseOrError(helloInputSchema, args, "hello");
        if ("error" in parsed) return parsed.error;
        const { name } = parsed.data;
        return textResponse(`Olá, ${name}! MCP está rodando.`);
      }
      case "search_professionals": {
        const parsed = safeParseOrError(searchProfessionalsSchema, args, "search_professionals");
        if ("error" in parsed) return parsed.error;
        const { service, city, minRating, maxPrice, sort } = parsed.data;
        const url = buildUrl("/professionals", { service, city, minRating, maxPrice, sort });

        try {
          const f = await ensureFetch();
          const resp = await f(url.toString());
          if (!resp?.ok) return textResponse(`Erro HTTP ${(resp as any)?.status} ao consultar ${url}`);
          const text = await jsonText(resp as any);
          return textResponse(text);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          return textResponse(`Falha ao chamar mock-api: ${msg}`);
        }
      }
      case "create_professional": {
        const resp = await requestJson("POST", "/professionals", args);
        const text = await jsonText(resp as any);
        return textResponse(text);
      }
      case "update_professional": {
        const { id, ...rest } = (args as any) || {};
        const f = await ensureFetch();
        const url = buildUrl(`/professionals/${id}`);
        try {
          const resp = await f(url.toString(), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(rest) } as any);
          if ((resp as any).status === 404) return textResponse("Profissional não encontrado");
          const text = await jsonText(resp as any);
          return textResponse(text);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          return textResponse(`Falha ao atualizar profissional: ${msg}`);
        }
      }
      case "delete_professional": {
        const { id } = (args as any) || {};
        const f = await ensureFetch();
        const url = buildUrl(`/professionals/${id}`);
        try {
          const resp = await f(url.toString(), { method: "DELETE" } as any);
          if ((resp as any).status === 204) return textResponse("OK");
          const text = await (resp as any).text();
          return textResponse(text);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          return textResponse(`Falha ao remover profissional: ${msg}`);
        }
      }
      default:
        return textResponse(`Ferramenta desconhecida: ${toolName}`);
    }
  });

  await server.connect(new StdioServerTransport());
}

main().catch((err) => {
  console.error("MCP server failed:", err);
  process.exit(1);
});