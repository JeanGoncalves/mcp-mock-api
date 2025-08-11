export const toolDescriptions = [
  {
    name: 'hello',
    description: 'Saúda o usuário',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Nome da pessoa a ser saudada' },
      },
      required: ['name'],
      additionalProperties: false,
    } as const,
  },
  {
    name: 'search_professionals',
    description: 'Busca profissionais no mock-api filtrando por service, city, minRating, maxPrice e sort',
    inputSchema: {
      type: 'object',
      properties: {
        service: { type: 'string', enum: ['beleza', 'mecânico', 'construção', 'limpeza', 'outro'] },
        city: { type: 'string' },
        minRating: { type: 'number' },
        maxPrice: { type: 'number' },
        sort: { type: 'string', enum: ['relevance', 'price', 'rating'] },
      },
      additionalProperties: false,
    } as const,
  },
  {
    name: 'create_professional',
    description: 'Cria um novo profissional no mock-api',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        services: { type: 'array', items: { type: 'string', enum: ['beleza', 'mecânico', 'construção', 'limpeza', 'outro'] } },
        basePrice: { type: 'number' },
        rating: { type: 'number' },
        reviewCount: { type: 'number' },
        location: { type: 'object', properties: { lat: { type: 'number' }, lng: { type: 'number' } }, required: ['lat', 'lng'], additionalProperties: false },
        city: { type: 'string' },
        workingHours: { type: 'array', items: { type: 'object', properties: { day: { type: 'string' }, hours: { type: 'string' } }, required: ['day', 'hours'], additionalProperties: false } },
        diary: { type: 'array', items: { type: 'object', properties: { date: { type: 'string' }, time: { type: 'string' }, status: { type: 'string' } }, required: ['date', 'time', 'status'], additionalProperties: false } },
      },
      required: ['name', 'services', 'basePrice', 'location', 'city', 'workingHours'],
      additionalProperties: false,
    } as const,
  },
  {
    name: 'update_professional',
    description: 'Atualiza um profissional por ID',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        name: { type: 'string' },
        services: { type: 'array', items: { type: 'string' } },
        basePrice: { type: 'number' },
        rating: { type: 'number' },
        reviewCount: { type: 'number' },
        location: { type: 'object', properties: { lat: { type: 'number' }, lng: { type: 'number' } }, required: [], additionalProperties: false },
        city: { type: 'string' },
        workingHours: { type: 'array', items: { type: 'object', properties: { day: { type: 'string' }, hours: { type: 'string' } }, required: [], additionalProperties: false } },
        diary: { type: 'array', items: { type: 'object', properties: { date: { type: 'string' }, time: { type: 'string' }, status: { type: 'string' } }, required: [], additionalProperties: false } },
      },
      required: ['id'],
      additionalProperties: false,
    } as const,
  },
  {
    name: 'delete_professional',
    description: 'Remove um profissional por ID',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'number' } },
      required: ['id'],
      additionalProperties: false,
    } as const,
  },
]


