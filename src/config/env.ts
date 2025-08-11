export function getBaseUrl(): string {
  return process.env.MOCK_API_BASE_URL || 'http://localhost:3001'
}


