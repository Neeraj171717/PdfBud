import { NextRequest, NextResponse } from 'next/server'
import { extractTextFromPDF } from '@/lib/pdf-server-utils'
import fs from 'fs'
import path from 'path'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Testing PDF extraction with Dummy Project.pdf')
    
    // Read the PDF file
    const pdfPath = 'C:/PdfBud/Dummy Project.pdf'
    
    if (!fs.existsSync(pdfPath)) {
      return NextResponse.json(
        { error: 'PDF file not found at specified path' },
        { status: 404 }
      )
    }
    
    const buffer = fs.readFileSync(pdfPath)
    console.log('📄 PDF file loaded, size:', buffer.length, 'bytes')
    
    // Extract text using our current function
    const extractedText = await extractTextFromPDF(buffer)
    
    console.log('📝 Extracted text length:', extractedText.length)
    console.log('📝 First 500 characters:', extractedText.substring(0, 500))
    
    return NextResponse.json({
      success: true,
      message: 'PDF text extraction test completed',
      data: {
        fileSize: buffer.length,
        extractedTextLength: extractedText.length,
        firstChars: extractedText.substring(0, 200),
        lastChars: extractedText.substring(Math.max(0, extractedText.length - 200)),
        hasSpacingIssue: extractedText.includes(' a n d ') || extractedText.includes(' t h e '),
        sampleWords: extractedText.split(' ').slice(0, 20)
      }
    })
    
  } catch (error: any) {
    console.error('PDF extraction test error:', error)
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}