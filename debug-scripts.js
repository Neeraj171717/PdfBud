// PdfBud Application Debugging Scripts
// Copy and paste these scripts into the respective files to enable detailed logging

// =============================================================================
// 1. AUTHENTICATION DEBUGGING
// Add to: src/contexts/AuthContext.tsx (in the useEffect hook)
// =============================================================================

const authDebugScript = `
// Add this inside the useEffect in AuthContext.tsx
console.log('🔐 Auth State Change:', {
  event: event,
  session: session ? {
    user_id: session.user.id,
    email: session.user.email,
    expires_at: session.expires_at,
    access_token_present: !!session.access_token,
    refresh_token_present: !!session.refresh_token
  } : null,
  timestamp: new Date().toISOString(),
  loading: loading
});

if (session?.user) {
  console.log('👤 User Profile:', {
    id: session.user.id,
    email: session.user.email,
    created_at: session.user.created_at,
    last_sign_in_at: session.user.last_sign_in_at,
    app_metadata: session.user.app_metadata,
    user_metadata: session.user.user_metadata
  });
}
`;

// =============================================================================
// 2. FILE SELECTION DEBUGGING
// Add to: src/components/FileUpload.tsx (in handleFileSelect function)
// =============================================================================

const fileSelectionDebugScript = `
// Add this at the beginning of handleFileSelect function
console.log('📁 File Selection Event:', {
  eventType: 'file_selected',
  fileName: file.name,
  fileSize: file.size,
  fileSizeFormatted: (file.size / 1024 / 1024).toFixed(2) + ' MB',
  fileType: file.type,
  lastModified: new Date(file.lastModified).toISOString(),
  isValidPDF: file.type === 'application/pdf',
  timestamp: new Date().toISOString()
});

// File validation logging
if (file.type !== 'application/pdf') {
  console.warn('⚠️ Invalid File Type:', {
    expected: 'application/pdf',
    received: file.type,
    fileName: file.name
  });
}

if (file.size > 10 * 1024 * 1024) { // 10MB limit
  console.warn('⚠️ Large File Warning:', {
    fileSize: file.size,
    fileSizeMB: (file.size / 1024 / 1024).toFixed(2),
    limit: '10MB',
    fileName: file.name
  });
}
`;

// =============================================================================
// 3. UPLOAD INITIATION DEBUGGING
// Add to: src/components/FileUpload.tsx (in handleUpload function)
// =============================================================================

const uploadInitiationDebugScript = `
// Add this at the beginning of handleUpload function
const uploadStartTime = performance.now();
console.log('🚀 Upload Initiated:', {
  fileName: selectedFile.name,
  fileSize: selectedFile.size,
  uploadStartTime: uploadStartTime,
  timestamp: new Date().toISOString(),
  userAgent: navigator.userAgent,
  connectionType: navigator.connection?.effectiveType || 'unknown'
});

// Add this before the fetch call
console.log('📤 Sending Upload Request:', {
  endpoint: '/api/upload',
  method: 'POST',
  hasFile: formData.has('file'),
  timestamp: new Date().toISOString()
});

// Add this in the success block
console.log('✅ Upload Response Received:', {
  status: response.status,
  statusText: response.statusText,
  uploadDuration: performance.now() - uploadStartTime,
  timestamp: new Date().toISOString()
});

// Add this in the error block
console.error('❌ Upload Failed:', {
  error: error.message,
  uploadDuration: performance.now() - uploadStartTime,
  timestamp: new Date().toISOString()
});
`;

// =============================================================================
// 4. SERVER-SIDE UPLOAD API DEBUGGING
// Add to: src/app/api/upload/route.ts (throughout the POST function)
// =============================================================================

const serverUploadDebugScript = `
// Add this at the very beginning of the POST function
console.log('🌐 Upload API Request Received:', {
  timestamp: new Date().toISOString(),
  method: request.method,
  url: request.url,
  contentType: request.headers.get('content-type'),
  userAgent: request.headers.get('user-agent'),
  contentLength: request.headers.get('content-length')
});

// Add this after user authentication
console.log('👤 User Authenticated:', {
  userId: user.id,
  userEmail: user.email,
  timestamp: new Date().toISOString()
});

// Add this after form data parsing
console.log('📋 Form Data Parsed:', {
  hasFile: !!file,
  fileName: file?.name,
  fileSize: file?.size,
  fileType: file?.type,
  timestamp: new Date().toISOString()
});

// Add this after PDF text extraction
console.log('📖 PDF Text Extracted:', {
  fileName: file.name,
  originalFileSize: file.size,
  extractedTextLength: text.length,
  extractedTextPreview: text.substring(0, 200) + '...',
  hasContent: text.trim().length > 0,
  timestamp: new Date().toISOString()
});

// Add this after text chunking
console.log('✂️ Text Chunked:', {
  originalTextLength: text.length,
  chunksGenerated: chunks.length,
  averageChunkSize: Math.round(chunks.reduce((sum, chunk) => sum + chunk.length, 0) / chunks.length),
  firstChunkPreview: chunks[0]?.substring(0, 100) + '...',
  lastChunkPreview: chunks[chunks.length - 1]?.substring(0, 100) + '...',
  timestamp: new Date().toISOString()
});

// Add this before embedding generation
console.log('🧠 Starting Embedding Generation:', {
  chunksToProcess: chunks.length,
  embeddingModel: process.env.HUGGINGFACE_EMBEDDING_MODEL,
  apiKeyPresent: !!process.env.HUGGINGFACE_API_KEY,
  timestamp: new Date().toISOString()
});

// Add this after embedding generation
console.log('✨ Embeddings Generated:', {
  embeddingsCount: embeddings.length,
  embeddingDimension: embeddings[0]?.length || 0,
  firstEmbeddingPreview: embeddings[0]?.slice(0, 5),
  embeddingMagnitude: embeddings[0] ? Math.sqrt(embeddings[0].reduce((sum, val) => sum + val * val, 0)) : 0,
  timestamp: new Date().toISOString()
});

// Add this before database operations
console.log('🗄️ Starting Database Operations:', {
  userId: user.id,
  documentTitle: title,
  chunksToStore: chunks.length,
  embeddingsToStore: embeddings.length,
  timestamp: new Date().toISOString()
});

// Add this after document insertion
console.log('📝 Document Record Created:', {
  documentId: document.id,
  title: document.title,
  userId: document.user_id,
  createdAt: document.created_at,
  timestamp: new Date().toISOString()
});

// Add this after chunks insertion
console.log('🧩 Document Chunks Stored:', {
  documentId: document.id,
  chunksStored: chunks.length,
  embeddingDimensions: embeddings[0]?.length,
  totalVectorDataSize: embeddings.reduce((sum, emb) => sum + emb.length, 0),
  timestamp: new Date().toISOString()
});

// Add this for file storage
console.log('☁️ File Storage Operation:', {
  fileName: file.name,
  fileSize: file.size,
  storagePath: \`\${user.id}/\${file.name}\`,
  bucketName: 'documents',
  timestamp: new Date().toISOString()
});

// Add this at the end of successful processing
console.log('🎉 Upload Processing Complete:', {
  documentId: document.id,
  processingSuccess: true,
  totalProcessingTime: Date.now() - startTime, // Add startTime at beginning
  timestamp: new Date().toISOString()
});
`;

// =============================================================================
// 5. PDF EXTRACTION DEBUGGING
// Add to: src/lib/pdf-server-utils.ts (in extractTextFromPDF function)
// =============================================================================

const pdfExtractionDebugScript = `
// Add this at the beginning of extractTextFromPDF function
console.log('📖 PDF Extraction Started:', {
  bufferSize: buffer.length,
  bufferSizeFormatted: (buffer.length / 1024).toFixed(2) + ' KB',
  timestamp: new Date().toISOString()
});

// Add this after successful parsing
console.log('📄 PDF Parsed Successfully:', {
  pageCount: data.Pages?.length || 0,
  hasPages: !!data.Pages,
  timestamp: new Date().toISOString()
});

// Add this during text extraction loop
data.Pages?.forEach((page, index) => {
  console.log(\`📃 Processing Page \${index + 1}:\`, {
    pageNumber: index + 1,
    textsCount: page.Texts?.length || 0,
    hasContent: !!(page.Texts && page.Texts.length > 0),
    timestamp: new Date().toISOString()
  });
});

// Add this after text extraction completion
console.log('✅ PDF Text Extraction Complete:', {
  extractedTextLength: text.length,
  extractedTextPreview: text.substring(0, 200) + '...',
  pageCount: data.Pages?.length || 0,
  hasContent: text.trim().length > 0,
  averageTextPerPage: data.Pages?.length ? Math.round(text.length / data.Pages.length) : 0,
  timestamp: new Date().toISOString()
});
`;

// =============================================================================
// 6. HUGGING FACE EMBEDDING DEBUGGING
// Add to: src/lib/openrouter.ts (in generateEmbeddings function)
// =============================================================================

const embeddingDebugScript = `
// Add this at the beginning of generateEmbeddings function
console.log('🤖 Hugging Face Embedding Request:', {
  model: process.env.HUGGINGFACE_EMBEDDING_MODEL,
  textLength: text.length,
  textPreview: text.substring(0, 100) + '...',
  apiKeyPresent: !!process.env.HUGGINGFACE_API_KEY,
  apiKeyLength: process.env.HUGGINGFACE_API_KEY?.length || 0,
  timestamp: new Date().toISOString()
});

// Add this before the API call
console.log('📡 Making API Request to Hugging Face:', {
  url: \`https://api-inference.huggingface.co/models/\${process.env.HUGGINGFACE_EMBEDDING_MODEL}\`,
  method: 'POST',
  hasAuthorization: !!process.env.HUGGINGFACE_API_KEY,
  timestamp: new Date().toISOString()
});

// Add this after successful response
console.log('✨ Hugging Face Response Received:', {
  responseStatus: response.status,
  responseStatusText: response.statusText,
  hasData: !!data,
  embeddingLength: Array.isArray(data) ? data.length : 0,
  timestamp: new Date().toISOString()
});

// Add this after embedding validation
console.log('🔍 Embedding Validation:', {
  isArray: Array.isArray(data),
  embeddingDimension: data?.length || 0,
  expectedDimension: 384,
  dimensionMatch: data?.length === 384,
  firstFewValues: data?.slice(0, 5),
  magnitude: data ? Math.sqrt(data.reduce((sum, val) => sum + val * val, 0)) : 0,
  timestamp: new Date().toISOString()
});
`;

// =============================================================================
// 7. DATABASE OPERATIONS DEBUGGING
// Add these throughout database operations in upload/route.ts
// =============================================================================

const databaseDebugScript = `
// Add this before document insertion
console.log('💾 Inserting Document Record:', {
  userId: user.id,
  title: title,
  fileName: file.name,
  fileSize: file.size,
  timestamp: new Date().toISOString()
});

// Add this after document insertion
console.log('📄 Document Inserted Successfully:', {
  documentId: document.id,
  title: document.title,
  userId: document.user_id,
  fileName: document.file_name,
  fileSize: document.file_size,
  createdAt: document.created_at,
  timestamp: new Date().toISOString()
});

// Add this before chunks insertion
console.log('🧩 Preparing Chunk Insertion:', {
  documentId: document.id,
  chunksCount: chunks.length,
  embeddingsCount: embeddings.length,
  chunkDataSample: {
    chunkLength: chunks[0]?.length,
    embeddingDimension: embeddings[0]?.length,
    chunkPreview: chunks[0]?.substring(0, 50) + '...'
  },
  timestamp: new Date().toISOString()
});

// Add this after chunks insertion
console.log('✅ Chunks Inserted Successfully:', {
  documentId: document.id,
  chunksInserted: chunks.length,
  embeddingDimensions: embeddings[0]?.length,
  totalVectorData: embeddings.reduce((sum, emb) => sum + emb.length, 0),
  timestamp: new Date().toISOString()
});

// Add this for storage operations
console.log('☁️ Supabase Storage Upload:', {
  bucketName: 'documents',
  filePath: \`\${user.id}/\${file.name}\`,
  fileSize: file.size,
  contentType: file.type,
  timestamp: new Date().toISOString()
});
`;

// =============================================================================
// 8. CLIENT-SIDE RESPONSE HANDLING DEBUGGING
// Add to: src/components/FileUpload.tsx (in response handling)
// =============================================================================

const responseHandlingDebugScript = `
// Add this in the success response handling
console.log('🎉 Upload Success Response:', {
  responseStatus: response.status,
  responseData: result,
  documentId: result.documentId,
  uploadDuration: performance.now() - uploadStartTime,
  timestamp: new Date().toISOString()
});

// Add this in error handling
console.error('❌ Upload Error Response:', {
  responseStatus: response.status,
  responseStatusText: response.statusText,
  errorMessage: error.message,
  uploadDuration: performance.now() - uploadStartTime,
  timestamp: new Date().toISOString()
});
`;

// =============================================================================
// 9. DOCUMENT LIST UPDATE DEBUGGING
// Add to: src/components/DocumentList.tsx
// =============================================================================

const documentListDebugScript = `
// Add this in the useEffect for fetching documents
console.log('📋 Fetching Documents:', {
  userId: user?.id,
  timestamp: new Date().toISOString()
});

// Add this after successful document fetch
console.log('📚 Documents Loaded:', {
  documentsCount: documents.length,
  latestDocument: documents[0] ? {
    id: documents[0].id,
    title: documents[0].title,
    createdAt: documents[0].created_at
  } : null,
  allDocumentTitles: documents.map(doc => doc.title),
  timestamp: new Date().toISOString()
});
`;

// =============================================================================
// 10. GLOBAL ERROR MONITORING
// Add to: src/app/layout.tsx or create a separate error monitoring component
// =============================================================================

const globalErrorMonitoringScript = `
// Add this to monitor all unhandled errors
if (typeof window !== 'undefined') {
  // Monitor unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    console.error('🚨 Unhandled Promise Rejection:', {
      reason: event.reason,
      stack: event.reason?.stack,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent
    });
  });

  // Monitor global JavaScript errors
  window.addEventListener('error', (event) => {
    console.error('🚨 Global JavaScript Error:', {
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      error: event.error,
      stack: event.error?.stack,
      timestamp: new Date().toISOString(),
      url: window.location.href
    });
  });

  // Monitor network errors
  const originalFetch = window.fetch;
  window.fetch = async (...args) => {
    const startTime = performance.now();
    try {
      const response = await originalFetch(...args);
      console.log('🌐 Network Request:', {
        url: args[0],
        method: args[1]?.method || 'GET',
        status: response.status,
        duration: performance.now() - startTime,
        timestamp: new Date().toISOString()
      });
      return response;
    } catch (error) {
      console.error('🚨 Network Error:', {
        url: args[0],
        method: args[1]?.method || 'GET',
        error: error.message,
        duration: performance.now() - startTime,
        timestamp: new Date().toISOString()
      });
      throw error;
    }
  };
}
`;

// =============================================================================
// 11. PERFORMANCE MONITORING
// Add this as a utility class that can be used throughout the application
// =============================================================================

const performanceMonitoringScript = `
class PerformanceTracker {
  constructor() {
    this.metrics = {};
  }

  start(operation) {
    this.metrics[operation] = {
      startTime: performance.now(),
      startTimestamp: new Date().toISOString()
    };
    console.log(\`⏱️ Performance Tracking Started: \${operation}\`, {
      operation,
      startTime: this.metrics[operation].startTime,
      timestamp: this.metrics[operation].startTimestamp
    });
  }

  end(operation) {
    if (!this.metrics[operation]) {
      console.warn(\`⚠️ Performance tracking not started for: \${operation}\`);
      return;
    }

    const endTime = performance.now();
    const duration = endTime - this.metrics[operation].startTime;
    
    console.log(\`📊 Performance Tracking Complete: \${operation}\`, {
      operation,
      duration: duration.toFixed(2) + 'ms',
      startTime: this.metrics[operation].startTime,
      endTime,
      timestamp: new Date().toISOString()
    });

    delete this.metrics[operation];
    return duration;
  }

  measure(operation, fn) {
    this.start(operation);
    const result = fn();
    
    if (result instanceof Promise) {
      return result.finally(() => this.end(operation));
    } else {
      this.end(operation);
      return result;
    }
  }
}

// Usage example:
// const tracker = new PerformanceTracker();
// tracker.start('pdf-upload');
// // ... upload code ...
// tracker.end('pdf-upload');
//
// Or use the measure method:
// const result = await tracker.measure('pdf-processing', async () => {
//   return await processPDF(file);
// });
`;

console.log('📋 PdfBud Debugging Scripts Ready!');
console.log('Copy and paste the relevant scripts into your application files to enable detailed logging.');
console.log('Available scripts:', {
  authDebugScript: 'Authentication flow debugging',
  fileSelectionDebugScript: 'File selection debugging',
  uploadInitiationDebugScript: 'Upload initiation debugging',
  serverUploadDebugScript: 'Server-side upload processing debugging',
  pdfExtractionDebugScript: 'PDF text extraction debugging',
  embeddingDebugScript: 'Hugging Face embedding generation debugging',
  databaseDebugScript: 'Database operations debugging',
  responseHandlingDebugScript: 'Client response handling debugging',
  documentListDebugScript: 'Document list update debugging',
  globalErrorMonitoringScript: 'Global error monitoring',
  performanceMonitoringScript: 'Performance tracking utilities'
});

// Export all scripts for easy access
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    authDebugScript,
    fileSelectionDebugScript,
    uploadInitiationDebugScript,
    serverUploadDebugScript,
    pdfExtractionDebugScript,
    embeddingDebugScript,
    databaseDebugScript,
    responseHandlingDebugScript,
    documentListDebugScript,
    globalErrorMonitoringScript,
    performanceMonitoringScript
  };
}