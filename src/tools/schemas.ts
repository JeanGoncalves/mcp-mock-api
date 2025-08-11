import { z } from 'zod'

export const helloInputSchema = z.object({
  name: z.string().min(1, 'informe um nome'),
})

export const searchProfessionalsSchema = z.object({
  service: z.enum(['beleza', 'mecânico', 'construção', 'limpeza', 'outro']).optional(),
  city: z.string().optional(),
  minRating: z.number().min(0).max(5).optional(),
  maxPrice: z.number().min(0).optional(),
  sort: z.enum(['relevance', 'price', 'rating']).optional(),
})

export type SearchProfessionalsInput = typeof searchProfessionalsSchema._type


