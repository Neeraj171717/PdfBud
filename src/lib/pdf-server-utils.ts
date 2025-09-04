// Server-side PDF utilities (Node.js dependencies allowed)

// Extract text content from PDF buffer
export async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  try {
    console.log('Starting PDF text extraction, buffer size:', buffer.length)
    
    // Dynamic import of pdf2json for Node.js compatibility
    const PDFParser = (await import('pdf2json')).default
    console.log('pdf2json imported successfully')
    
    return new Promise((resolve, reject) => {
      const pdfParser = new PDFParser(null, 1)
      
      pdfParser.on('pdfParser_dataError', (errData: any) => {
        console.error('PDF parsing error:', errData.parserError)
        reject(new Error(`PDF parsing failed: ${errData.parserError}`))
      })
      
      pdfParser.on('pdfParser_dataReady', (pdfData: any) => {
        try {
          console.log('PDF parsed successfully, pages:', pdfData.Pages?.length || 0)
          
          let fullText = ''
          
          if (pdfData.Pages) {
            pdfData.Pages.forEach((page: any, pageIndex: number) => {
              if (page.Texts) {
                const pageText = page.Texts
                  .map((textItem: any) => {
                    return textItem.R
                      ?.map((run: any) => decodeURIComponent(run.T || ''))
                      .join('') || ''
                  })
                  .join(' ') // Add space between text items
                
                // Fix the character spacing issue by implementing a more aggressive approach
                let cleanPageText = pageText
                
                // Step 1: Split into potential words and clean each
                const words = cleanPageText.split(/\s+/)
                const cleanedWords = words.map(word => {
                  // If a "word" is just single characters separated by spaces, join them
                  if (word.length <= 3 && /^[a-zA-Z]$/.test(word)) {
                    return word // Keep single letters as is for now
                  }
                  return word
                })
                
                // Step 2: Rejoin and apply pattern-based fixes
                cleanPageText = cleanedWords.join(' ')
                
                // Step 3: Aggressive character joining for obvious cases
                 // Apply multiple passes to catch all spacing issues
                 for (let i = 0; i < 3; i++) {
                   cleanPageText = cleanPageText
                     // Join sequences of single letters
                     .replace(/\b([a-z])\s+([a-z])\s+([a-z])\s+([a-z])\s+([a-z])\s+([a-z])/g, '$1$2$3$4$5$6')
                     .replace(/\b([a-z])\s+([a-z])\s+([a-z])\s+([a-z])\s+([a-z])/g, '$1$2$3$4$5')
                     .replace(/\b([a-z])\s+([a-z])\s+([a-z])\s+([a-z])/g, '$1$2$3$4')
                     .replace(/\b([a-z])\s+([a-z])\s+([a-z])/g, '$1$2$3')
                     .replace(/\b([a-z])\s+([a-z])\b/g, '$1$2')
                     // Join capital + lowercase sequences
                     .replace(/\b([A-Z])\s+([a-z])/g, '$1$2')
                     // Join within words (non-word-boundary)
                     .replace(/([a-z])\s+([a-z])/g, '$1$2')
                     // Clean up any remaining single character "words"
                     .replace(/\s([a-z])\s/g, '$1')
                 }
                 
                 // Dictionary-based word separation
                  const commonWords = [
                    'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'up', 'about', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'between', 'among',
                    'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'must', 'shall',
                    'this', 'that', 'these', 'those', 'what', 'which', 'who', 'when', 'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such',
                    'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just', 'now', 'here', 'there', 'then', 'them', 'they', 'their', 'our', 'your', 'his', 'her', 'its', 'my',
                    'code', 'coding', 'vibe', 'programming', 'software', 'development', 'approach', 'modern', 'intuitive', 'feel', 'elegant', 'functional', 'readable', 'aesthetic', 'pleasing'
                  ];
                  
                  // Function to separate concatenated words
                  function separateWords(text: string): string {
                    let result = text;
                    
                    // First, handle obvious separations
                    result = result
                      .replace(/([a-z])([A-Z])/g, '$1 $2') // CamelCase
                      .replace(/([.!?,:;])([a-zA-Z])/g, '$1 $2') // After punctuation
                      .replace(/([0-9])([a-zA-Z])/g, '$1 $2') // Number to letter
                      .replace(/([a-zA-Z])([0-9])/g, '$1 $2'); // Letter to number
                    
                    // Try to separate common words
                    for (const word of commonWords) {
                      const regex = new RegExp(`(\\w)(${word})([a-z])`, 'gi');
                      result = result.replace(regex, '$1 $2 $3');
                      
                      const regex2 = new RegExp(`([a-z])(${word})(\\w)`, 'gi');
                      result = result.replace(regex2, '$1 $2 $3');
                    }
                    
                    return result
                      .replace(/\s+([.!?,:;])/g, '$1')
                      .replace(/([.!?])\s+/g, '$1 ')
                      .replace(/\s+/g, ' ')
                      .trim();
                  }
                  
                  cleanPageText = separateWords(cleanPageText)
                
                fullText += cleanPageText + '\n'
                console.log(`Extracted text from page ${pageIndex + 1}, length: ${cleanPageText.length}`)
              }
            })
          }
          
          console.log('Total extracted text length:', fullText.length)
          resolve(fullText.trim())
        } catch (parseError: any) {
          console.error('Error processing PDF data:', parseError)
          reject(new Error(`Failed to process PDF data: ${parseError.message}`))
        }
      })
      
      // Parse PDF from buffer
      pdfParser.parseBuffer(buffer)
    })
    
  } catch (error: any) {
    console.error('Error extracting text from PDF:', {
      message: error.message,
      stack: error.stack,
      name: error.name
    })
    throw new Error(`Failed to extract text from PDF: ${error.message}`)
  }
}

// Chunk text into segments of 500-1000 words
export function chunkText(text: string, minWords = 500, maxWords = 1000): string[] {
  // Clean and normalize text
  const cleanText = text
    .replace(/\s+/g, ' ') // Replace multiple whitespace with single space
    .replace(/\n+/g, ' ') // Replace newlines with spaces
    .trim()

  const words = cleanText.split(' ')
  const chunks: string[] = []
  
  let currentChunk: string[] = []
  
  for (const word of words) {
    currentChunk.push(word)
    
    // If we've reached the maximum words, create a chunk
    if (currentChunk.length >= maxWords) {
      chunks.push(currentChunk.join(' '))
      currentChunk = []
    }
    // If we've reached minimum words and hit a sentence boundary, create a chunk
    else if (currentChunk.length >= minWords && word.match(/[.!?]$/)) {
      chunks.push(currentChunk.join(' '))
      currentChunk = []
    }
  }
  
  // Add remaining words as the last chunk if any
  if (currentChunk.length > 0) {
    chunks.push(currentChunk.join(' '))
  }
  
  return chunks.filter(chunk => chunk.trim().length > 0)
}