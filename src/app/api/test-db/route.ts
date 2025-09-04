import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// Test endpoint to verify database connection and schema
export async function GET(request: NextRequest) {
  try {
    console.log('🧪 Database Connection Test Endpoint Called');
    
    const testResults = {
      timestamp: new Date().toISOString(),
      connection: false,
      tables: {},
      rls: {},
      storage: {},
      errors: []
    };

    // Test 1: Basic connection
    try {
      const { data, error } = await supabaseAdmin
        .from('documents')
        .select('count')
        .limit(1);
      
      if (error) {
        testResults.errors.push(`Connection error: ${error.message}`);
      } else {
        testResults.connection = true;
        console.log('✅ Database connection successful');
      }
    } catch (error) {
      testResults.errors.push(`Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Test 2: Check table structure
    try {
      // Check documents table
      const { data: documentsSchema, error: documentsError } = await supabaseAdmin
        .from('documents')
        .select('*')
        .limit(0);
      
      testResults.tables.documents = {
        exists: !documentsError,
        error: documentsError?.message || null
      };

      // Check document_chunks table
      const { data: chunksSchema, error: chunksError } = await supabaseAdmin
        .from('document_chunks')
        .select('*')
        .limit(0);
      
      testResults.tables.document_chunks = {
        exists: !chunksError,
        error: chunksError?.message || null
      };

      // Check chat_messages table
      const { data: messagesSchema, error: messagesError } = await supabaseAdmin
        .from('chat_messages')
        .select('*')
        .limit(0);
      
      testResults.tables.chat_messages = {
        exists: !messagesError,
        error: messagesError?.message || null
      };

      console.log('📋 Table structure check completed');
    } catch (error) {
      testResults.errors.push(`Table structure check failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Test 3: Check RLS policies (basic test)
    try {
      // Test with a non-existent user ID to see if RLS is working
      const { data: rlsTest, error: rlsError } = await supabaseAdmin
        .from('documents')
        .select('id')
        .eq('user_id', '00000000-0000-0000-0000-000000000000')
        .limit(1);
      
      testResults.rls.documents = {
        tested: true,
        error: rlsError?.message || null,
        note: 'RLS policies are bypassed with admin client'
      };

      console.log('🔒 RLS policies check completed');
    } catch (error) {
      testResults.errors.push(`RLS test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Test 4: Check storage bucket
    try {
      const { data: buckets, error: bucketsError } = await supabaseAdmin
        .storage
        .listBuckets();
      
      const documentsBucket = buckets?.find(bucket => bucket.name === 'documents');
      
      testResults.storage.buckets = {
        total: buckets?.length || 0,
        documentsBucketExists: !!documentsBucket,
        documentsBucketPublic: documentsBucket?.public || false,
        error: bucketsError?.message || null
      };

      console.log('☁️ Storage buckets check completed');
    } catch (error) {
      testResults.errors.push(`Storage test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Test 5: Test vector operations (if pgvector is available)
    try {
      const { data: vectorTest, error: vectorError } = await supabaseAdmin
        .rpc('match_documents', {
          query_embedding: Array(384).fill(0.1), // Test embedding
          match_threshold: 0.5,
          match_count: 1
        });
      
      testResults.vector = {
        functionExists: !vectorError,
        error: vectorError?.message || null,
        note: 'Vector similarity search function test'
      };

      console.log('🧠 Vector operations check completed');
    } catch (error) {
      testResults.errors.push(`Vector operations test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Calculate overall health score
    const totalTests = 5;
    const passedTests = [
      testResults.connection,
      testResults.tables.documents?.exists,
      testResults.tables.document_chunks?.exists,
      testResults.tables.chat_messages?.exists,
      testResults.storage.buckets?.documentsBucketExists
    ].filter(Boolean).length;

    const healthScore = Math.round((passedTests / totalTests) * 100);

    const result = {
      success: testResults.connection && testResults.errors.length === 0,
      message: testResults.connection 
        ? `Database tests completed. Health score: ${healthScore}%`
        : 'Database connection failed',
      healthScore,
      testResults,
      recommendations: [
        ...(testResults.connection ? [] : ['Check Supabase connection settings']),
        ...(testResults.tables.documents?.exists ? [] : ['Run database schema setup from README.md']),
        ...(testResults.storage.buckets?.documentsBucketExists ? [] : ['Create documents storage bucket in Supabase dashboard']),
        ...(testResults.errors.length === 0 ? [] : ['Review error messages for specific issues'])
      ]
    };

    console.log('✅ Database Test Result:', result);

    return NextResponse.json(result, { 
      status: testResults.connection ? 200 : 500,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });

  } catch (error) {
    console.error('❌ Database Test Error:', error);
    
    return NextResponse.json({
      success: false,
      message: 'Database test failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}