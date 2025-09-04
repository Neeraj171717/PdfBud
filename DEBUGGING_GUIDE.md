# PdfBud Complete Workflow Debugging Guide

This guide provides a comprehensive step-by-step breakdown of the PDF upload workflow in PdfBud, along with debugging scripts for each scenario.

## 🔄 Complete Workflow Overview

### Phase 1: User Authentication & Setup
1. User visits the application
2. Authentication check (Supabase Auth)
3. Dashboard loads with upload interface

### Phase 2: File Selection & Validation
1. User clicks "Choose File" or drags PDF
2. File validation (type, size)
3. Upload button becomes enabled

### Phase 3: Upload Initiation
1. User clicks "Upload" button
2. FormData creation with file
3. API request to `/api/upload`

### Phase 4: Server-Side Processing
1. File reception and validation
2. PDF text extraction (pdf2json)
3. Text chunking (1000 chars with 200 overlap)
4. Embedding generation (Hugging Face API)
5. Database storage (documents + chunks)
6. File storage (Supabase Storage)
7. Response with document metadata

### Phase 5: Client-Side Completion
1. Success/error handling
2. UI updates (document list refresh)
3. User feedback (notifications)

---

## 🐛 Debugging Scripts for Each Scenario

### 1. Authentication Debugging

```javascript
// Debug authentication state
const debugAuth = async () => {
  console.log('🔐 Authentication Debug Started');
  
  try {
    // Check if user is logged in
    const response = await fetch('/api/auth/user');
    const authData = await response.json();
    
    console.log('Auth Status:', {
      isAuthenticated: !!authData.user,
      userId: authData.user?.id,
      email: authData.user?.email,
      sessionExpiry: authData.session?.expires_at
    });
    
    // Check Supabase client
    if (window.supabase) {
      const { data: { session } } = await window.supabase.auth.getSession();
      console.log('Supabase Session:', session);
    }
    
  } catch (error) {
    console.error('❌ Auth Debug Error:', error);
  }
};

// Run in browser console
debugAuth();
```

### 2. File Selection Debugging

```javascript
// Debug file selection and validation
const debugFileSelection = (fileInput) => {
  console.log('📁 File Selection Debug Started');
  
  fileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    
    if (!file) {
      console.log('❌ No file selected');
      return;
    }
    
    console.log('File Details:', {
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: new Date(file.lastModified),
      sizeInMB: (file.size / 1024 / 1024).toFixed(2)
    });
    
    // Validate file type
    const isPDF = file.type === 'application/pdf';
    console.log('PDF Validation:', isPDF ? '✅ Valid PDF' : '❌ Not a PDF');
    
    // Validate file size (assuming 10MB limit)
    const isValidSize = file.size <= 10 * 1024 * 1024;
    console.log('Size Validation:', isValidSize ? '✅ Valid size' : '❌ File too large');
    
    // Check if file can be read
    const reader = new FileReader();
    reader.onload = () => {
      console.log('✅ File readable, first 100 bytes:', 
        new Uint8Array(reader.result.slice(0, 100)));
    };
    reader.onerror = () => {
      console.error('❌ File read error:', reader.error);
    };
    reader.readAsArrayBuffer(file.slice(0, 1024));
  });
};

// Usage: debugFileSelection(document.querySelector('input[type="file"]'));
```

### 3. Upload API Debugging

```javascript
// Debug upload API call
const debugUpload = async (file) => {
  console.log('📤 Upload Debug Started');
  
  const formData = new FormData();
  formData.append('file', file);
  
  // Add debugging headers
  const startTime = Date.now();
  
  try {
    console.log('🚀 Sending upload request...');
    
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
      // Don't set Content-Type header, let browser set it with boundary
    });
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log('📊 Upload Response:', {
      status: response.status,
      statusText: response.statusText,
      duration: `${duration}ms`,
      headers: Object.fromEntries(response.headers.entries())
    });
    
    const responseData = await response.json();
    
    if (response.ok) {
      console.log('✅ Upload Success:', responseData);
    } else {
      console.error('❌ Upload Failed:', responseData);
    }
    
    return responseData;
    
  } catch (error) {
    console.error('❌ Upload Error:', error);
    throw error;
  }
};
```

### 4. Server-Side PDF Processing Debugging

```javascript
// Add this to your upload route.ts for debugging
const debugPDFProcessing = async (file) => {
  console.log('📄 PDF Processing Debug Started');
  
  try {
    // Log file details
    console.log('File Info:', {
      name: file.name,
      size: file.size,
      type: file.type
    });
    
    // Convert to buffer
    const buffer = Buffer.from(await file.arrayBuffer());
    console.log('Buffer created:', buffer.length, 'bytes');
    
    // Check PDF header
    const header = buffer.slice(0, 8).toString();
    console.log('PDF Header:', header);
    
    if (!header.startsWith('%PDF')) {
      throw new Error('Invalid PDF file - missing PDF header');
    }
    
    // Import pdf2json
    const PDFParser = require('pdf2json');
    const pdfParser = new PDFParser();
    
    return new Promise((resolve, reject) => {
      pdfParser.on('pdfParser_dataError', (errData) => {
        console.error('❌ PDF Parse Error:', errData);
        reject(new Error(`PDF parsing failed: ${errData.parserError}`));
      });
      
      pdfParser.on('pdfParser_dataReady', (pdfData) => {
        try {
          console.log('📊 PDF Parsed Successfully');
          
          // Extract text from all pages
          let fullText = '';
          
          if (pdfData.Pages) {
            pdfData.Pages.forEach((page, pageIndex) => {
              console.log(`Processing page ${pageIndex + 1}`);
              
              if (page.Texts) {
                page.Texts.forEach(textItem => {
                  if (textItem.R) {
                    textItem.R.forEach(textRun => {
                      if (textRun.T) {
                        fullText += decodeURIComponent(textRun.T) + ' ';
                      }
                    });
                  }
                });
              }
              fullText += '\n';
            });
          }
          
          console.log('📝 Text Extraction Results:', {
            totalPages: pdfData.Pages?.length || 0,
            totalCharacters: fullText.length,
            firstChars: fullText.substring(0, 200) + '...',
            isEmpty: fullText.trim().length === 0
          });
          
          resolve(fullText.trim());
          
        } catch (error) {
          console.error('❌ Text Extraction Error:', error);
          reject(error);
        }
      });
      
      // Parse the PDF
      pdfParser.parseBuffer(buffer);
    });
    
  } catch (error) {
    console.error('❌ PDF Processing Error:', error);
    throw error;
  }
};
```

### 5. Text Chunking Debugging

```javascript
// Debug text chunking process
const debugTextChunking = (text) => {
  console.log('✂️ Text Chunking Debug Started');
  
  const chunkSize = 1000;
  const overlap = 200;
  const chunks = [];
  
  console.log('Input Text:', {
    length: text.length,
    firstChars: text.substring(0, 100) + '...',
    lastChars: '...' + text.substring(text.length - 100)
  });
  
  for (let i = 0; i < text.length; i += chunkSize - overlap) {
    const chunk = text.slice(i, i + chunkSize);
    chunks.push({
      index: chunks.length,
      startPos: i,
      endPos: i + chunkSize,
      length: chunk.length,
      content: chunk,
      preview: chunk.substring(0, 50) + '...'
    });
  }
  
  console.log('Chunking Results:', {
    totalChunks: chunks.length,
    avgChunkSize: chunks.reduce((sum, chunk) => sum + chunk.length, 0) / chunks.length,
    chunks: chunks.map(chunk => ({
      index: chunk.index,
      length: chunk.length,
      preview: chunk.preview
    }))
  });
  
  return chunks.map(chunk => chunk.content);
};
```

### 6. Hugging Face Embedding Debugging

```javascript
// Debug Hugging Face embedding generation
const debugEmbeddings = async (text) => {
  console.log('🤗 Hugging Face Embedding Debug Started');
  
  try {
    const response = await fetch('/api/test-embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text })
    });
    
    const result = await response.json();
    
    console.log('Embedding Test Result:', {
      success: result.success,
      embeddingLength: result.embedding?.length,
      healthScore: result.healthScore,
      apiResponseTime: result.apiResponseTime,
      errors: result.errors
    });
    
    if (result.embedding) {
      console.log('Embedding Sample:', {
        first10: result.embedding.slice(0, 10),
        last10: result.embedding.slice(-10),
        min: Math.min(...result.embedding),
        max: Math.max(...result.embedding),
        avg: result.embedding.reduce((a, b) => a + b, 0) / result.embedding.length
      });
    }
    
    return result;
    
  } catch (error) {
    console.error('❌ Embedding Debug Error:', error);
    throw error;
  }
};
```

### 7. Database Operations Debugging

```javascript
// Debug database operations
const debugDatabase = async () => {
  console.log('🗄️ Database Debug Started');
  
  try {
    // Test database connection and schema
    const dbResponse = await fetch('/api/test-db');
    const dbResult = await dbResponse.json();
    
    console.log('Database Test Result:', {
      success: dbResult.success,
      healthScore: dbResult.healthScore,
      tables: dbResult.testResults?.tables,
      vectorOperations: dbResult.testResults?.vectorOperations,
      errors: dbResult.errors
    });
    
    // Test document insertion
    const testDoc = {
      title: 'Test Document',
      content: 'This is a test document for debugging.',
      file_path: 'test/debug-doc.pdf'
    };
    
    console.log('Testing document insertion...');
    
    return dbResult;
    
  } catch (error) {
    console.error('❌ Database Debug Error:', error);
    throw error;
  }
};
```

### 8. Storage Operations Debugging

```javascript
// Debug Supabase storage operations
const debugStorage = async (file) => {
  console.log('💾 Storage Debug Started');
  
  try {
    // Test storage configuration
    const storageResponse = await fetch('/api/test-storage');
    const storageResult = await storageResponse.json();
    
    console.log('Storage Test Result:', {
      success: storageResult.success,
      healthScore: storageResult.healthScore,
      buckets: storageResult.storageInfo,
      permissions: storageResult.testResults?.permissions,
      errors: storageResult.testResults?.buckets?.errors
    });
    
    // Test actual file upload if file provided
    if (file) {
      console.log('Testing file upload...');
      
      const formData = new FormData();
      formData.append('file', file);
      
      const uploadResponse = await fetch('/api/test-storage', {
        method: 'POST',
        body: formData
      });
      
      const uploadResult = await uploadResponse.json();
      
      console.log('File Upload Test:', {
        success: uploadResult.success,
        fileInfo: uploadResult.fileInfo,
        publicUrl: uploadResult.publicUrl
      });
    }
    
    return storageResult;
    
  } catch (error) {
    console.error('❌ Storage Debug Error:', error);
    throw error;
  }
};
```

### 9. Complete Workflow Testing

```javascript
// Test the complete workflow end-to-end
const debugCompleteWorkflow = async (file) => {
  console.log('🔄 Complete Workflow Debug Started');
  
  const results = {
    auth: null,
    fileValidation: null,
    upload: null,
    database: null,
    storage: null,
    embeddings: null
  };
  
  try {
    // Step 1: Check authentication
    console.log('Step 1: Authentication check...');
    results.auth = await debugAuth();
    
    // Step 2: Validate file
    console.log('Step 2: File validation...');
    if (file) {
      results.fileValidation = {
        name: file.name,
        size: file.size,
        type: file.type,
        isPDF: file.type === 'application/pdf',
        isValidSize: file.size <= 10 * 1024 * 1024
      };
    }
    
    // Step 3: Test database
    console.log('Step 3: Database test...');
    results.database = await debugDatabase();
    
    // Step 4: Test storage
    console.log('Step 4: Storage test...');
    results.storage = await debugStorage();
    
    // Step 5: Test embeddings
    console.log('Step 5: Embeddings test...');
    results.embeddings = await debugEmbeddings('Test text for embedding generation');
    
    // Step 6: Full upload test
    if (file && results.auth && results.database?.success && results.storage?.success) {
      console.log('Step 6: Full upload test...');
      results.upload = await debugUpload(file);
    }
    
    console.log('🎉 Complete Workflow Debug Results:', results);
    
    return results;
    
  } catch (error) {
    console.error('❌ Complete Workflow Debug Error:', error);
    return { ...results, error: error.message };
  }
};
```

---

## 🚨 Common Error Scenarios & Solutions

### 1. Authentication Errors
- **Error**: "User not authenticated"
- **Debug**: Check session expiry, refresh tokens
- **Solution**: Re-login or implement token refresh

### 2. File Upload Errors
- **Error**: "File too large" or "Invalid file type"
- **Debug**: Check file size and MIME type
- **Solution**: Validate on client-side before upload

### 3. PDF Processing Errors
- **Error**: "PDF parsing failed"
- **Debug**: Check PDF structure and corruption
- **Solution**: Try different PDF or repair file

### 4. Embedding Generation Errors
- **Error**: "Hugging Face API error"
- **Debug**: Check API key and model availability
- **Solution**: Verify credentials and model name

### 5. Database Errors
- **Error**: "RLS policy violation"
- **Debug**: Check user permissions and policies
- **Solution**: Update RLS policies or use admin client

### 6. Storage Errors
- **Error**: "Bucket not found"
- **Debug**: Check bucket existence and permissions
- **Solution**: Create bucket or update policies

---

## 🔧 Quick Debug Commands

```javascript
// Run all tests quickly
const quickDebug = async () => {
  console.log('🚀 Quick Debug Started');
  
  const tests = [
    { name: 'Environment', url: '/api/test-env' },
    { name: 'Database', url: '/api/test-db' },
    { name: 'Storage', url: '/api/test-storage' },
    { name: 'Embeddings', url: '/api/test-embeddings' }
  ];
  
  for (const test of tests) {
    try {
      const response = await fetch(test.url);
      const result = await response.json();
      console.log(`${test.name}: ${result.success ? '✅' : '❌'} (${result.healthScore || 0}%)`);
    } catch (error) {
      console.log(`${test.name}: ❌ Error - ${error.message}`);
    }
  }
};

// Run in browser console
quickDebug();
```

---

## 📊 Performance Monitoring

```javascript
// Monitor upload performance
const monitorUploadPerformance = async (file) => {
  const metrics = {
    fileSize: file.size,
    startTime: Date.now(),
    phases: {}
  };
  
  // Track each phase
  const trackPhase = (phase) => {
    const now = Date.now();
    metrics.phases[phase] = {
      startTime: now,
      duration: null
    };
    
    return () => {
      metrics.phases[phase].duration = Date.now() - now;
    };
  };
  
  try {
    const endFileValidation = trackPhase('fileValidation');
    // File validation logic here
    endFileValidation();
    
    const endUpload = trackPhase('upload');
    const result = await debugUpload(file);
    endUpload();
    
    metrics.totalDuration = Date.now() - metrics.startTime;
    metrics.uploadSpeed = (file.size / 1024 / 1024) / (metrics.totalDuration / 1000); // MB/s
    
    console.log('📊 Upload Performance Metrics:', metrics);
    
    return { result, metrics };
    
  } catch (error) {
    metrics.error = error.message;
    console.error('❌ Performance Monitoring Error:', metrics);
    throw error;
  }
};
```

This debugging guide provides comprehensive tools to troubleshoot every aspect of the PdfBud upload workflow. Use these scripts in your browser console or integrate them into your development workflow for effective debugging.