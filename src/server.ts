import { z } from "zod";
import { Server as MCPServer } from "@modelcontextprotocol/sdk/server/index";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types";

async function main() {
    const server = new MCPServer({ name: "mcp-mock-api", version: "0.1.0" });

    // Capabilities: declare that this server supports tools
    server.registerCapabilities({ tools: {} });

    const helloInputSchema = z.object({
        name: z.string().min(1, "informe um nome"),
    });

    const searchProfessionalsInput = z.object({
        service: z.enum(["beleza", "mecânico", "construção", "limpeza", "outro"]).optional(),
        city: z.string().optional(),
        minRating: z.number().min(0).max(5).optional(),
        maxPrice: z.number().min(0).optional(),
        sort: z.enum(["relevance", "price", "rating"]).optional(),
    });

    const tools = [
        {
            name: "hello",
            description: "Saúda o usuário",
            inputSchema: {
                type: "object",
                properties: {
                    name: {
                        type: "string",
                        description: "Nome da pessoa a ser saudada"
                    },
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
                service: {
                    type: "string", 
                    enum: [
                        "beleza", 
                        "mecânico", 
                        "construção", 
                        "limpeza", 
                        "outro"]
                    },
                city: {
                    type: "string"
                },
                minRating: {
                    type: "number"
                },
                maxPrice: {
                    type: "number"
                },
                sort: {
                    type: "string",
                    enum: [
                        "relevance",
                        "price",
                        "rating"
                    ]
                },
            },
            additionalProperties: false,
            } as const,
        },
    ];

    server.setRequestHandler(ListToolsRequestSchema, async () => {
        return { tools };
    });

    server.setRequestHandler(CallToolRequestSchema, async (request) => {
        const toolName = request.params?.name;
        const args = (request.params?.arguments ?? {}) as unknown;

        if (toolName === "hello") {
        const parsed = helloInputSchema.safeParse(args);
        if (!parsed.success) {
            return {
                content: [
                    { type: "text", text: `Argumentos inválidos para hello: ${parsed.error.message}` },
                ],
            };
        }
        const { name } = parsed.data;
        return { content: [{ type: "text", text: `Olá, ${name}! MCP está rodando.` }] };
        }

        if (toolName === "search_professionals") {
            const parsed = searchProfessionalsInput.safeParse(args);
            if (!parsed.success) {
                return {
                content: [
                    { type: "text", text: `Argumentos inválidos para search_professionals: ${parsed.error.message}` },
                ],
                };
            }

            const { service, city, minRating, maxPrice, sort } = parsed.data;
            const baseUrl = process.env.MOCK_API_BASE_URL || "http://localhost:3001";
            const url = new URL("/professionals", baseUrl);
            if (service) url.searchParams.set("service", service);
            if (city) url.searchParams.set("city", city);
            if (typeof minRating === "number") url.searchParams.set("minRating", String(minRating));
            if (typeof maxPrice === "number") url.searchParams.set("maxPrice", String(maxPrice));
            if (sort) url.searchParams.set("sort", sort);

            try {
                const fetchFn: any = (globalThis as any).fetch;
                const resp = await fetchFn(url.toString());
                if (!resp?.ok) {
                return { content: [{ type: "text", text: `Erro HTTP ${resp?.status} ao consultar ${url}` }] };
                }
                const data = await resp.json();
                const text = typeof data === "string" ? data : JSON.stringify(data, null, 2);
                return { content: [{ type: "text", text }] };
            } catch (err) {
                const msg = err instanceof Error ? err.message : String(err);
                return { content: [{ type: "text", text: `Falha ao chamar mock-api: ${msg}` }] };
            }
        }

        return { content: [{ type: "text", text: `Ferramenta desconhecida: ${toolName}` }] };
    });

    await server.connect(new StdioServerTransport());
}

main().catch((err) => {
  console.error("MCP server failed:", err);
  process.exit(1);
});