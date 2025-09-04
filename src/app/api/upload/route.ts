import { NextRequest, NextResponse } from 'next/server'
import { supabase, supabaseAdmin } from '@/lib/supabase'
import { extractTextFromPDF, chunkText } from '@/lib/pdf-server-utils'
import { generateEmbeddings } from '@/lib/openrouter'
import { createClient } from '@supabase/supabase-js'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const userId = formData.get('userId') as string

    console.log('Upload API - Received userId:', userId)
    console.log('Upload API - userId type:', typeof userId)
    console.log('Upload API - userId length:', userId?.length)

    if (!file || !userId) {
      return NextResponse.json(
        { error: 'Missing file or user ID' },
        { status: 400 }
      )
    }

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(userId)) {
      console.error('Invalid UUID format for userId:', userId)
      return NextResponse.json(
        { error: 'Invalid user ID format' },
        { status: 400 }
      )
    }

    // Validate file type and size
    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Only PDF files are allowed' },
        { status: 400 }
      )
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      return NextResponse.json(
        { error: 'File size must be less than 10MB' },
        { status: 400 }
      )
    }

    // Generate unique filename
    const timestamp = Date.now()
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')
    const fileName = `${timestamp}_${sanitizedName}`
    const filePath = `documents/${userId}/${fileName}`

    // Upload file to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from('documents')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      })

    if (uploadError) {
      console.error('Upload error:', uploadError)
      return NextResponse.json(
        { error: 'Failed to upload file' },
        { status: 500 }
      )
    }

    // Create document record in database
    console.log('Creating document record for user:', userId, 'filename:', file.name)
    const { data: document, error: dbError } = await supabaseAdmin
      .from('documents')
      .insert({
        user_id: userId,
        title: file.name.replace(/\.pdf$/i, ''), // Use filename without extension as title
        filename: file.name,
        file_path: filePath,
        file_size: file.size,
        status: 'processing'
      })
      .select()
      .single()

    if (dbError) {
      console.error('Database error:', dbError)
      // Clean up uploaded file
      await supabaseAdmin.storage.from('documents').remove([filePath])
      return NextResponse.json(
        { error: 'Failed to create document record' },
        { status: 500 }
      )
    }
    
    console.log('Document record created successfully:', document.id)

    // Extract buffer before background processing to avoid File object issues
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    
    // Process PDF in background
    processPDFAsync(document.id, filePath, buffer)
      .catch(error => {
        console.error('Background processing error:', error)
        // Update document status to failed
        supabaseAdmin
          .from('documents')
          .update({ status: 'failed' })
          .eq('id', document.id)
          .then(() => console.log('Document status updated to failed'))
      })

    return NextResponse.json({
      success: true,
      document: {
        id: document.id,
        filename: document.filename,
        status: document.status,
        created_at: document.created_at
      }
    })

  } catch (error) {
    console.error('Upload API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Background processing function
async function processPDFAsync(documentId: string, filePath: string, buffer: Buffer) {
  try {
    console.log(`Starting processing for document ${documentId}`)

    // Extract text from PDF
    const text = await extractTextFromPDF(buffer)

    if (!text || text.trim().length === 0) {
      throw new Error('No text could be extracted from the PDF')
    }

    // Chunk the text
    const chunks = chunkText(text, 800, 100) // 800 words per chunk, 100 word overlap

    console.log(`Generated ${chunks.length} chunks for document ${documentId}`)

    // Generate embeddings for each chunk
    const chunkPromises = chunks.map(async (chunk, index) => {
      try {
        const embedding = await generateEmbeddings(chunk)
        
        return {
          document_id: documentId,
          chunk_index: index,
          content: chunk,
          embedding: embedding,
          word_count: chunk.split(/\s+/).length
        }
      } catch (error) {
        console.error(`Error processing chunk ${index}:`, error)
        throw error
      }
    })

    const chunksWithEmbeddings = await Promise.all(chunkPromises)

    // Save chunks to database
    console.log('Saving', chunksWithEmbeddings.length, 'chunks to database...')
    const { error: chunksError } = await supabaseAdmin
      .from('document_chunks')
      .insert(chunksWithEmbeddings)

    if (chunksError) {
      console.error('Chunks save error:', chunksError)
      throw new Error(`Failed to save chunks: ${chunksError.message}`)
    }
    
    console.log('Chunks saved successfully')

    // Update document status to completed
    const { error: updateError } = await supabaseAdmin
      .from('documents')
      .update({ 
        status: 'completed',
        processed_at: new Date().toISOString()
      })
      .eq('id', documentId)

    if (updateError) {
      throw new Error(`Failed to update document status: ${updateError.message}`)
    }

    console.log(`Successfully processed document ${documentId}`)

  } catch (error) {
    console.error(`Processing failed for document ${documentId}:`, error)
    
    // Update document status to failed
    await supabaseAdmin
      .from('documents')
      .update({ status: 'failed' })
      .eq('id', documentId)
  }
}