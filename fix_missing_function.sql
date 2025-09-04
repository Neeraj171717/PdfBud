-- Fix for missing match_documents function
-- Execute this SQL in your Supabase SQL Editor

-- Create vector similarity search function
CREATE OR REPLACE FUNCTION match_documents (
  query_embedding vector(768),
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

-- Verify the function was created successfully
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_name = 'match_documents' 
AND routine_schema = 'public';