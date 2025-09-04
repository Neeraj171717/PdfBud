-- Fix embedding dimensions to match Cohere embed-english-v3.0 model (1024 dimensions)
-- Execute this SQL in your Supabase SQL Editor

-- First, drop the existing function
DROP FUNCTION IF EXISTS match_documents(vector, float, int, uuid);

-- Update the document_chunks table to use 1024 dimensions for Cohere embeddings
ALTER TABLE document_chunks 
ALTER COLUMN embedding TYPE vector(1024);

-- Recreate the match_documents function with correct dimensions
CREATE OR REPLACE FUNCTION match_documents (
  query_embedding vector(1024),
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

-- Clear existing chunks since they have wrong dimensions
DELETE FROM document_chunks;

-- Update document status to pending so they can be reprocessed
UPDATE documents SET status = 'pending', processed_at = NULL;

-- Verify the function was created successfully
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_name = 'match_documents' 
AND routine_schema = 'public';

-- Verify the column type was updated
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'document_chunks' 
AND column_name = 'embedding';}}}