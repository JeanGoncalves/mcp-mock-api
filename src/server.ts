import { toolDescriptions } from './tools/definitions'
import { handleCreateProfessional, handleDeleteProfessional, handleHello, handleSearchProfessionals, handleUpdateProfessional } from './tools/handlers'
import { textResponse } from './lib/response'

async function main() {
  const { Server: MCPServer } = await import('@modelcontextprotocol/sdk/server/index.js')
  const { StdioServerTransport } = await import('@modelcontextprotocol/sdk/server/stdio.js')
  const { ListToolsRequestSchema, CallToolRequestSchema } = await import('@modelcontextprotocol/sdk/types.js')

  const server = new MCPServer({ name: 'mcp-mock-api', version: '0.1.0' })
  server.registerCapabilities({ tools: {} })

  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: toolDescriptions }))

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const toolName = request.params?.name as string | undefined
    const args = (request.params?.arguments ?? {}) as unknown
    if (!toolName) return textResponse('Ferramenta não informada')

    switch (toolName) {
      case 'hello':
        return handleHello(args)
      case 'search_professionals':
        return handleSearchProfessionals(args)
      case 'create_professional':
        return handleCreateProfessional(args)
      case 'update_professional':
        return handleUpdateProfessional(args)
      case 'delete_professional':
        return handleDeleteProfessional(args)
      default:
        return textResponse(`Ferramenta desconhecida: ${toolName}`)
    }
  })

  await server.connect(new StdioServerTransport())
}

main().catch((err) => {
  console.error('MCP server failed:', err)
  process.exit(1)
})