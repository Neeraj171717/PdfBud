import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Debug Chunks Endpoint Called')
    
    // Get all document chunks with their content
    const { data: chunks, error } = await supabaseAdmin
      .from('document_chunks')
      .select(`
        id,
        document_id,
        chunk_index,
        content,
        word_count,
        documents!inner(
          id,
          filename,
          status
        )
      `)
      .order('document_id', { ascending: true })
      .order('chunk_index', { ascending: true })
      .limit(10)

    if (error) {
      console.error('Error fetching chunks:', error)
      return NextResponse.json(
        { error: 'Failed to fetch chunks' },
        { status: 500 }
      )
    }

    console.log(`📊 Found ${chunks?.length || 0} chunks`)
    
    // Format the response for easier debugging
    const debugInfo = {
      totalChunks: chunks?.length || 0,
      chunks: chunks?.map(chunk => ({
        id: chunk.id,
        document_id: chunk.document_id,
        chunk_index: chunk.chunk_index,
        filename: chunk.documents?.filename,
        document_status: chunk.documents?.status,
        content_preview: chunk.content?.substring(0, 200) + '...',
        content_length: chunk.content?.length || 0,
        word_count: chunk.word_count,
        has_embedding: !!chunk.embedding
      })) || []
    }

    console.log('📋 Debug Info:', JSON.stringify(debugInfo, null, 2))

    return NextResponse.json({
      success: true,
      message: 'Chunks debug info retrieved successfully',
      data: debugInfo
    })

  } catch (error) {
    console.error('Debug chunks error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}