import OpenAI from 'openai'
import { CohereClient } from 'cohere-ai'

// OpenRouter client for chat models
const openRouterClient = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
  defaultHeaders: {
    'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL,
    'X-Title': 'PdfBud - AI Document Analysis'
  }
})

// OpenAI client for embeddings (fallback)
const openaiClient = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
})

// Cohere client for embeddings (primary)
const cohereClient = new CohereClient({ 
  token: process.env.COHERE_API_KEY 
})

export { openRouterClient as openai }

// Available models for different tasks
export const MODELS = {
  CHAT: 'qwen/qwen-2.5-coder-32b-instruct',
  EMBEDDINGS: 'embed-english-v3.0', // Cohere embedding model
  OPENAI_EMBEDDINGS: 'text-embedding-3-small' // OpenAI embedding model (fallback)
} as const

// Generate embeddings using Cohere API with OpenAI fallback
export async function generateEmbeddings(input: string | string[], retries = 3): Promise<any> {
  const cohereApiKey = process.env.COHERE_API_KEY
  const openaiApiKey = process.env.OPENAI_API_KEY
  
  if (!cohereApiKey && !openaiApiKey) {
    throw new Error('Neither COHERE_API_KEY nor OPENAI_API_KEY is configured')
  }

  // Determine which API to use
  const useCohere = !!cohereApiKey
  console.log(`Generating ${useCohere ? 'Cohere' : 'OpenAI'} embeddings for input type:`, typeof input)
  
  const texts = Array.isArray(input) ? input : [input]
  const embeddings = []
  
  for (let i = 0; i < texts.length; i++) {
    const text = texts[i]
    let lastError: Error | null = null
    
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        console.log(`Attempt ${attempt + 1}/${retries} for text ${i + 1}/${texts.length}`)
        
        let embedding;
        
        if (useCohere) {
          // Use Cohere API
          const response = await cohereClient.embed({
            texts: [text],
            model: MODELS.EMBEDDINGS,
            inputType: 'search_document'
          })
          
          if (!response.embeddings || response.embeddings.length === 0) {
            throw new Error('Invalid embedding response from Cohere API')
          }
          
          embedding = response.embeddings[0]
        } else {
          // Fallback to OpenAI API
          const response = await openaiClient.embeddings.create({
            model: MODELS.OPENAI_EMBEDDINGS,
            input: text,
            encoding_format: 'float'
          })
          
          if (!response.data || response.data.length === 0) {
            throw new Error('Invalid embedding response from OpenAI API')
          }
          
          embedding = response.data[0].embedding
        }
        
        embeddings.push({ embedding, index: i })
        break // Success, exit retry loop
        
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error')
        console.error(`Error generating embedding for text ${i} (attempt ${attempt + 1}):`, lastError.message)
        
        if (attempt === retries - 1) {
          throw new Error(`Failed to generate embedding after ${retries} attempts: ${lastError.message}`)
        }
        
        // Wait before retry
        const waitTime = Math.pow(2, attempt) * 1000
        await new Promise(resolve => setTimeout(resolve, waitTime))
      }
    }
  }
  
  const provider = useCohere ? 'Cohere' : 'OpenAI'
  console.log(`Generated ${embeddings.length} ${provider} embeddings with ${embeddings[0]?.embedding?.length || 0} dimensions`)
  
  // Return single embedding for single input, array for multiple inputs
  if (!Array.isArray(input)) {
    return embeddings[0]?.embedding || []
  }
  
  return embeddings
}

// Generate AI response based on context and query
export async function generateResponse(
  query: string,
  context: string,
  chatHistory: Array<{ role: 'user' | 'assistant'; content: string }> = []
): Promise<string> {
  try {
    const systemPrompt = `You are an AI assistant specialized in analyzing PDF documents. You have access to the content of a PDF document and should provide accurate, helpful responses based on that content.

Document Context:
${context}

Instructions:
- Answer questions based on the provided document context
- If the answer isn't in the document, clearly state that
- Provide specific references to relevant sections when possible
- Be concise but thorough in your responses`

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...chatHistory.slice(-10), // Keep last 10 messages for context
      { role: 'user' as const, content: query }
    ]

    const response = await openRouterClient.chat.completions.create({
      model: MODELS.CHAT,
      messages,
      temperature: 0.7,
      max_tokens: 1000
    })

    return response.choices[0]?.message?.content || 'I apologize, but I was unable to generate a response.'
  } catch (error) {
    console.error('Error generating AI response:', error)
    throw new Error('Failed to generate AI response')
  }
}