import { NextRequest, NextResponse } from 'next/server'
import { supabase, supabaseAdmin } from '@/lib/supabase'
import { generateResponse, generateEmbeddings } from '@/lib/openrouter'
import { cosineSimilarity } from '@/lib/pdf-utils'

export async function POST(request: NextRequest) {
  try {
    const { message, documentId, sessionId } = await request.json()
    console.log('Chat API received:', { message: !!message, documentId, sessionId })

    if (!message || !documentId || !sessionId) {
      console.error('Missing required fields:', { message: !!message, documentId: !!documentId, sessionId: !!sessionId })
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Get document chunks with embeddings using admin client
    const { data: chunks, error: chunksError } = await supabaseAdmin
      .from('document_chunks')
      .select('*')
      .eq('document_id', documentId)

    if (chunksError) {
      console.error('Error fetching chunks:', chunksError)
      return NextResponse.json(
        { error: 'Failed to fetch document chunks' },
        { status: 500 }
      )
    }

    if (!chunks || chunks.length === 0) {
      console.error('No chunks found for document:', documentId)
      return NextResponse.json(
        { error: 'Document not processed yet' },
        { status: 400 }
      )
    }
    
    console.log('Found', chunks.length, 'chunks for document:', documentId)

    // Generate embedding for the user's message
    const messageEmbedding = await generateEmbeddings(message);

    // Find most relevant chunks using cosine similarity
    console.log('Message embedding generated, finding relevant chunks...')
    const chunksWithSimilarity = chunks
      .map(chunk => ({
        ...chunk,
        similarity: cosineSimilarity(messageEmbedding, chunk.embedding as number[])
      }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5) // Top 5 most relevant chunks
    
    console.log('Found', chunksWithSimilarity.length, 'relevant chunks with similarities:', chunksWithSimilarity.map(c => c.similarity.toFixed(3)))

    // Get recent chat history for context using admin client
    const { data: recentMessages, error: messagesError } = await supabaseAdmin
      .from('chat_messages')
      .select('role, content')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false })
      .limit(10)

    if (messagesError) {
      console.error('Error fetching messages:', messagesError)
    }

    const chatHistory = (recentMessages || []).reverse()

    // Prepare context from relevant chunks
    const context = chunksWithSimilarity
      .map(chunk => chunk.content)
      .join('\n\n')

    // Generate AI response
    console.log('Generating AI response with context length:', context.length, 'chat history length:', chatHistory.length)
    let aiResponse: string
    try {
      aiResponse = await generateResponse(message, context, chatHistory)
      console.log('Successfully generated AI response, length:', aiResponse.length)
    } catch (error) {
      console.error('Error generating AI response:', error)
      return NextResponse.json(
        { error: 'Failed to generate response' },
        { status: 500 }
      )
    }

    return NextResponse.json({ response: aiResponse })

  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}