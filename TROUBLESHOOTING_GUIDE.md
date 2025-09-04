# PdfBud Troubleshooting Guide

## Current Issues Identified

Based on the error analysis, here are the main issues preventing document upload and loading:

### 1. Missing Storage Bucket ❌
**Error**: `documents` storage bucket doesn't exist in Supabase
**Impact**: File uploads fail, document storage impossible

### 2. Database Connectivity Issues ❌
**Error**: `fetch failed` when connecting to Supabase
**Impact**: Document loading fails, database operations fail

### 3. Potential Database Schema Issues ❌
**Error**: Tables may not exist or have incorrect structure
**Impact**: Document metadata cannot be stored

## Step-by-Step Resolution

### Step 1: Create Storage Bucket (CRITICAL)

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project: `trheofrdtdfwqhlxcxum`
3. Navigate to **Storage** in the left sidebar
4. Click **Create Bucket**
5. Set bucket name: `documents`
6. Set bucket to **Public** (for file access)
7. Click **Create Bucket**

### Step 2: Set Up Storage Policies

After creating the bucket, set up RLS policies:

```sql
-- Allow authenticated users to upload files
CREATE POLICY "Users can upload their own files" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'documents' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow authenticated users to view their own files
CREATE POLICY "Users can view their own files" ON storage.objects
FOR SELECT USING (
  bucket_id = 'documents' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow authenticated users to delete their own files
CREATE POLICY "Users can delete their own files" ON storage.objects
FOR DELETE USING (
  bucket_id = 'documents' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);
```

### Step 3: Verify Database Schema

Go to **SQL Editor** in Supabase and run this schema:

```sql
-- Enable the vector extension
CRETE EXTENSION IF NOT EXISTS vector;

-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  file_type TEXT NOT NULL,
  file_url TEXT NOT NULL,
  upload_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create document_chunks table with 384-dimensional vectors
CREATE TABLE IF NOT EXISTS document_chunks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding vector(384),
  chunk_index INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create chat_messages table
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  response TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create RLS policies
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Documents policies
CREATE POLICY "Users can view their own documents" ON documents
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own documents" ON documents
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own documents" ON documents
FOR DELETE USING (auth.uid() = user_id);

-- Document chunks policies
CREATE POLICY "Users can view their own document chunks" ON document_chunks
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM documents 
    WHERE documents.id = document_chunks.document_id 
    AND documents.user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert their own document chunks" ON document_chunks
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM documents 
    WHERE documents.id = document_chunks.document_id 
    AND documents.user_id = auth.uid()
  )
);

-- Chat messages policies
CREATE POLICY "Users can view their own chat messages" ON chat_messages
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own chat messages" ON chat_messages
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create vector similarity search function
CREATE OR REPLACE FUNCTION match_documents (
  query_embedding vector(384),
  match_threshold float DEFAULT 0.78,
  match_count int DEFAULT 10,
  filter_user_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  document_id uuid,
  content text,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    document_chunks.id,
    document_chunks.document_id,
    document_chunks.content,
    1 - (document_chunks.embedding <=> query_embedding) AS similarity
  FROM document_chunks
  JOIN documents ON document_chunks.document_id = documents.id
  WHERE 
    (filter_user_id IS NULL OR documents.user_id = filter_user_id)
    AND 1 - (document_chunks.embedding <=> query_embedding) > match_threshold
  ORDER BY document_chunks.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
```

### Step 4: Test Connectivity

After completing steps 1-3, test the fixes:

```bash
# Test storage
Invoke-WebRequest -Uri "http://localhost:3001/api/test-storage" -Method GET

# Test database
Invoke-WebRequest -Uri "http://localhost:3001/api/test-db" -Method GET

# Test environment
Invoke-WebRequest -Uri "http://localhost:3001/api/test-env" -Method GET
```

### Step 5: Test Document Upload

Once all tests pass:
1. Go to http://localhost:3001
2. Sign in/Sign up
3. Try uploading a PDF document
4. Check if documents appear in the dashboard

## Common Issues and Solutions

### Issue: "fetch failed" errors
**Cause**: Network connectivity or Supabase configuration
**Solution**: 
- Check internet connection
- Verify Supabase project is active
- Ensure environment variables are correct

### Issue: "Upload failed" errors
**Cause**: Missing storage bucket or policies
**Solution**: Complete Step 1 and Step 2 above

### Issue: "Error loading documents: {}" 
**Cause**: Database schema missing or RLS policies blocking access
**Solution**: Complete Step 3 above

### Issue: Authentication problems
**Cause**: Supabase auth configuration
**Solution**: 
- Check auth settings in Supabase dashboard
- Verify redirect URLs are configured
- Ensure email confirmation is disabled for development

## Verification Checklist

- [ ] Storage bucket 'documents' exists and is public
- [ ] Storage RLS policies are set up
- [ ] Database tables exist (documents, document_chunks, chat_messages)
- [ ] Database RLS policies are configured
- [ ] Vector extension is enabled
- [ ] match_documents function exists
- [ ] All API tests return 200 status
- [ ] Authentication works
- [ ] Document upload succeeds
- [ ] Documents appear in dashboard
- [ ] Chat functionality works

## Next Steps

After resolving these issues:
1. Test the complete workflow
2. Upload a sample PDF
3. Verify document appears in dashboard
4. Test chat functionality with the uploaded document
5. Monitor for any additional errors

---

**Note**: These issues are common when setting up a new Supabase project. Following this guide should resolve the upload and document loading errors you're experiencing.