# PdfBud Application Workflow Guide

This document provides a detailed step-by-step breakdown of the PdfBud application workflow from user login to PDF upload and processing, including debugging scripts for each scenario.

## Complete User Journey

### 1. User Authentication Flow

#### Step 1.1: Initial Page Load
- **File**: `src/app/page.tsx`
- **Process**: Environment variables are checked, authentication state is verified
- **What happens**:
  - App checks for required environment variables (Supabase URL, OpenRouter API key, etc.)
  - AuthContext initializes and checks for existing session
  - User sees either login form or dashboard based on auth state

#### Step 1.2: User Login
- **File**: `src/components/auth/AuthPage.tsx`
- **Process**: User enters credentials and submits login form
- **What happens**:
  - Form data is sent to Supabase Auth
  - Session token is created and stored
  - User is redirected to dashboard

#### Debugging Script for Authentication:
```javascript
// Add to src/contexts/AuthContext.tsx in useEffect
console.log('🔐 Auth State Change:', {
  event: event,
  session: session ? {
    user_id: session.user.id,
    email: session.user.email,
    expires_at: session.expires_at
  } : null,
  timestamp: new Date().toISOString()
});
```

### 2. Dashboard and File Selection

#### Step 2.1: Dashboard Load
- **File**: `src/components/Dashboard.tsx`
- **Process**: Dashboard components are rendered
- **What happens**:
  - FileUpload component is initialized
  - DocumentList component fetches existing documents
  - ChatInterface is prepared for interaction

#### Step 2.2: PDF File Selection
- **File**: `src/components/FileUpload.tsx`
- **Process**: User clicks upload area or drags PDF file
- **What happens**:
  - File input is triggered
  - File validation occurs (PDF type, size limits)
  - Upload state is set to prepare for processing

#### Debugging Script for File Selection:
```javascript
// Add to src/components/FileUpload.tsx in handleFileSelect
console.log('📁 File Selected:', {
  fileName: file.name,
  fileSize: file.size,
  fileType: file.type,
  lastModified: new Date(file.lastModified).toISOString(),
  isValidPDF: file.type === 'application/pdf',
  timestamp: new Date().toISOString()
});
```

### 3. PDF Upload and Processing Pipeline

#### Step 3.1: File Upload Initiation
- **File**: `src/components/FileUpload.tsx` (handleUpload function)
- **Process**: FormData is created and sent to upload API
- **What happens**:
  - File is converted to FormData
  - POST request is made to `/api/upload`
  - Upload progress tracking begins

#### Step 3.2: Server-Side Upload Processing
- **File**: `src/app/api/upload/route.ts`
- **Process**: PDF file is received and processed
- **What happens**:
  1. **File Reception**: Multipart form data is parsed
  2. **Authentication Check**: User session is validated
  3. **File Validation**: PDF format and size are verified
  4. **PDF Text Extraction**: pdf2json extracts text content
  5. **Text Chunking**: Content is split into manageable chunks
  6. **Embedding Generation**: Each chunk is converted to vector embeddings using Hugging Face
  7. **Database Storage**: Document metadata and chunks are saved to Supabase
  8. **File Storage**: PDF file is uploaded to Supabase Storage

#### Debugging Script for Upload API:
```javascript
// Add to src/app/api/upload/route.ts at the beginning of POST function
console.log('🚀 Upload API Called:', {
  timestamp: new Date().toISOString(),
  contentType: request.headers.get('content-type'),
  userAgent: request.headers.get('user-agent')
});

// Add after file extraction
console.log('📄 PDF Processing:', {
  fileName: file.name,
  fileSize: file.size,
  extractedTextLength: text.length,
  chunksCount: chunks.length,
  timestamp: new Date().toISOString()
});

// Add after embedding generation
console.log('🧠 Embeddings Generated:', {
  totalChunks: chunks.length,
  embeddingDimension: embeddings[0]?.length || 0,
  huggingFaceModel: process.env.HUGGINGFACE_EMBEDDING_MODEL,
  timestamp: new Date().toISOString()
});

// Add after database insertion
console.log('💾 Database Storage:', {
  documentId: document.id,
  chunksStored: chunks.length,
  storageSuccess: true,
  timestamp: new Date().toISOString()
});
```

#### Step 3.3: PDF Text Extraction Details
- **Library**: pdf2json
- **Process**: PDF is parsed and text is extracted
- **What happens**:
  - PDF binary data is processed
  - Text content is extracted page by page
  - Formatting and structure are preserved where possible

#### Debugging Script for PDF Extraction:
```javascript
// Add to src/lib/pdf-server-utils.ts in extractTextFromPDF
console.log('📖 PDF Extraction Started:', {
  bufferSize: buffer.length,
  timestamp: new Date().toISOString()
});

// Add after successful extraction
console.log('✅ PDF Extraction Complete:', {
  extractedTextLength: text.length,
  pageCount: data.Pages?.length || 0,
  hasContent: text.trim().length > 0,
  timestamp: new Date().toISOString()
});
```

#### Step 3.4: Text Chunking Process
- **Function**: Text is split into overlapping chunks
- **Process**: Content is divided for optimal embedding
- **What happens**:
  - Text is split into chunks of ~1000 characters
  - Overlap is maintained between chunks for context
  - Each chunk is prepared for embedding generation

#### Debugging Script for Chunking:
```javascript
// Add chunking debug function to upload/route.ts
function debugChunking(text, chunks) {
  console.log('✂️ Text Chunking:', {
    originalTextLength: text.length,
    chunksGenerated: chunks.length,
    averageChunkSize: chunks.reduce((sum, chunk) => sum + chunk.length, 0) / chunks.length,
    firstChunkPreview: chunks[0]?.substring(0, 100) + '...',
    lastChunkPreview: chunks[chunks.length - 1]?.substring(0, 100) + '...',
    timestamp: new Date().toISOString()
  });
}
```

#### Step 3.5: Embedding Generation with Hugging Face
- **File**: `src/lib/openrouter.ts` (generateEmbeddings function)
- **Process**: Text chunks are converted to 384-dimensional vectors
- **What happens**:
  - API call is made to Hugging Face Inference API
  - sentence-transformers/all-MiniLM-L6-v2 model processes text
  - 384-dimensional embedding vectors are returned
  - Vectors are normalized and prepared for storage

#### Debugging Script for Embeddings:
```javascript
// Add to src/lib/openrouter.ts in generateEmbeddings
console.log('🤖 Hugging Face API Call:', {
  model: process.env.HUGGINGFACE_EMBEDDING_MODEL,
  textLength: text.length,
  apiKeyPresent: !!process.env.HUGGINGFACE_API_KEY,
  timestamp: new Date().toISOString()
});

// Add after successful response
console.log('✨ Embedding Generated:', {
  embeddingDimension: embedding.length,
  firstFewValues: embedding.slice(0, 5),
  magnitude: Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0)),
  timestamp: new Date().toISOString()
});
```

#### Step 3.6: Database Storage Operations
- **Tables**: documents, document_chunks
- **Process**: Metadata and embeddings are stored in Supabase
- **What happens**:
  1. Document record is created in `documents` table
  2. Each chunk with its embedding is stored in `document_chunks` table
  3. Vector similarity search index is updated
  4. RLS policies ensure user data isolation

#### Debugging Script for Database Operations:
```javascript
// Add to upload/route.ts before database operations
console.log('🗄️ Database Operation Starting:', {
  userId: user.id,
  documentTitle: title,
  chunksToStore: chunks.length,
  timestamp: new Date().toISOString()
});

// Add after document insertion
console.log('📝 Document Inserted:', {
  documentId: document.id,
  title: document.title,
  userId: document.user_id,
  timestamp: new Date().toISOString()
});

// Add after chunks insertion
console.log('🧩 Chunks Inserted:', {
  documentId: document.id,
  chunksStored: chunks.length,
  embeddingDimensions: embeddings[0]?.length,
  timestamp: new Date().toISOString()
});
```

#### Step 3.7: File Storage in Supabase Storage
- **Bucket**: documents
- **Process**: PDF file is uploaded to cloud storage
- **What happens**:
  - File is uploaded to Supabase Storage bucket
  - Unique file path is generated
  - Storage URL is linked to document record

#### Debugging Script for File Storage:
```javascript
// Add to upload/route.ts for storage operations
console.log('☁️ File Storage:', {
  fileName: file.name,
  fileSize: file.size,
  storagePath: `${user.id}/${file.name}`,
  bucketName: 'documents',
  timestamp: new Date().toISOString()
});
```

### 4. Post-Upload Operations

#### Step 4.1: Client-Side Response Handling
- **File**: `src/components/FileUpload.tsx`
- **Process**: Upload response is processed
- **What happens**:
  - Success/error status is displayed
  - Document list is refreshed
  - Upload form is reset

#### Step 4.2: Document List Update
- **File**: `src/components/DocumentList.tsx`
- **Process**: New document appears in user's document list
- **What happens**:
  - Component re-fetches documents from database
  - New document is displayed with metadata
  - Chat interface becomes available for the document

#### Debugging Script for Post-Upload:
```javascript
// Add to src/components/FileUpload.tsx in handleUpload success block
console.log('🎉 Upload Complete:', {
  responseStatus: response.status,
  documentId: result.documentId,
  processingTime: Date.now() - uploadStartTime,
  timestamp: new Date().toISOString()
});

// Add to src/components/DocumentList.tsx in useEffect
console.log('📋 Document List Updated:', {
  documentsCount: documents.length,
  latestDocument: documents[0]?.title,
  timestamp: new Date().toISOString()
});
```

## Error Scenarios and Debugging

### Common Error Points:

1. **Authentication Failures**
   - Invalid credentials
   - Expired sessions
   - Missing environment variables

2. **File Upload Errors**
   - Invalid file format
   - File size limits
   - Network connectivity issues

3. **PDF Processing Errors**
   - Corrupted PDF files
   - Password-protected PDFs
   - Unsupported PDF versions

4. **Embedding Generation Errors**
   - Hugging Face API failures
   - Rate limiting
   - Invalid API keys

5. **Database Errors**
   - RLS policy violations
   - Connection timeouts
   - Storage bucket issues

### Global Error Debugging Script:
```javascript
// Add to src/app/layout.tsx or a global error boundary
window.addEventListener('unhandledrejection', (event) => {
  console.error('🚨 Unhandled Promise Rejection:', {
    reason: event.reason,
    stack: event.reason?.stack,
    timestamp: new Date().toISOString(),
    url: window.location.href
  });
});

window.addEventListener('error', (event) => {
  console.error('🚨 Global Error:', {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    error: event.error,
    timestamp: new Date().toISOString()
  });
});
```

## Performance Monitoring

### Upload Performance Tracking:
```javascript
// Add to src/components/FileUpload.tsx
const performanceTracker = {
  uploadStart: 0,
  uploadEnd: 0,
  processingStart: 0,
  processingEnd: 0,
  
  startUpload() {
    this.uploadStart = performance.now();
    console.log('⏱️ Upload Performance Tracking Started');
  },
  
  endUpload() {
    this.uploadEnd = performance.now();
    console.log('📊 Upload Performance:', {
      totalTime: this.uploadEnd - this.uploadStart,
      uploadPhase: 'completed',
      timestamp: new Date().toISOString()
    });
  }
};
```

## Environment Variables Required

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# OpenRouter Configuration
OPENROUTER_API_KEY=your_openrouter_api_key

# Hugging Face Configuration
HUGGINGFACE_API_KEY=your_huggingface_api_key
HUGGINGFACE_EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2
```

## Database Schema Requirements

The application requires the following tables:
- `documents`: Stores document metadata
- `document_chunks`: Stores text chunks with embeddings (vector(384))
- `chat_messages`: Stores chat history

Storage bucket:
- `documents`: For PDF file storage

This comprehensive guide covers every step of the PdfBud workflow with detailed debugging capabilities for monitoring and troubleshooting each phase of the process.