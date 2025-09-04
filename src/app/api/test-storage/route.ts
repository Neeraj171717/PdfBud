import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// Test endpoint to verify Supabase storage configuration
export async function GET(request: NextRequest) {
  try {
    console.log('🧪 Supabase Storage Test Endpoint Called');
    
    const testResults = {
      timestamp: new Date().toISOString(),
      buckets: {
        list: [],
        documentsBucket: null,
        errors: []
      },
      permissions: {
        canList: false,
        canUpload: false,
        canDownload: false,
        errors: []
      },
      testFile: {
        uploaded: false,
        downloaded: false,
        deleted: false,
        errors: []
      }
    };

    // Test 1: List all buckets
    try {
      const { data: buckets, error: bucketsError } = await supabaseAdmin
        .storage
        .listBuckets();
      
      if (bucketsError) {
        testResults.buckets.errors.push(`List buckets error: ${bucketsError.message}`);
      } else {
        testResults.buckets.list = buckets || [];
        testResults.buckets.documentsBucket = buckets?.find(bucket => bucket.name === 'documents') || null;
        testResults.permissions.canList = true;
        
        console.log('📋 Storage buckets listed:', {
          totalBuckets: buckets?.length || 0,
          documentsBucketExists: !!testResults.buckets.documentsBucket
        });
      }
    } catch (error) {
      testResults.buckets.errors.push(`List buckets failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Test 2: Check documents bucket specifically
    if (testResults.buckets.documentsBucket) {
      try {
        const { data: files, error: listError } = await supabaseAdmin
          .storage
          .from('documents')
          .list('', {
            limit: 1
          });
        
        if (listError) {
          testResults.buckets.errors.push(`List files in documents bucket error: ${listError.message}`);
        } else {
          console.log('📁 Documents bucket accessible, files count:', files?.length || 0);
        }
      } catch (error) {
        testResults.buckets.errors.push(`Documents bucket access failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    // Test 3: Test file upload (with a small test file)
    const testFileName = `test-${Date.now()}.txt`;
    const testFileContent = 'This is a test file for PdfBud storage verification.';
    
    try {
      const { data: uploadData, error: uploadError } = await supabaseAdmin
        .storage
        .from('documents')
        .upload(`test/${testFileName}`, testFileContent, {
          contentType: 'text/plain',
          upsert: true
        });
      
      if (uploadError) {
        testResults.testFile.errors.push(`Upload test failed: ${uploadError.message}`);
      } else {
        testResults.testFile.uploaded = true;
        testResults.permissions.canUpload = true;
        
        console.log('📤 Test file uploaded successfully:', uploadData.path);
        
        // Test 4: Test file download
        try {
          const { data: downloadData, error: downloadError } = await supabaseAdmin
            .storage
            .from('documents')
            .download(`test/${testFileName}`);
          
          if (downloadError) {
            testResults.testFile.errors.push(`Download test failed: ${downloadError.message}`);
          } else {
            testResults.testFile.downloaded = true;
            testResults.permissions.canDownload = true;
            
            console.log('📥 Test file downloaded successfully');
          }
        } catch (error) {
          testResults.testFile.errors.push(`Download test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
        
        // Test 5: Test file deletion (cleanup)
        try {
          const { data: deleteData, error: deleteError } = await supabaseAdmin
            .storage
            .from('documents')
            .remove([`test/${testFileName}`]);
          
          if (deleteError) {
            testResults.testFile.errors.push(`Delete test failed: ${deleteError.message}`);
          } else {
            testResults.testFile.deleted = true;
            
            console.log('🗑️ Test file deleted successfully');
          }
        } catch (error) {
          testResults.testFile.errors.push(`Delete test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }
    } catch (error) {
      testResults.testFile.errors.push(`Upload test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Test 6: Check storage policies and permissions
    const storageInfo = {
      documentsBucketExists: !!testResults.buckets.documentsBucket,
      documentsBucketPublic: testResults.buckets.documentsBucket?.public || false,
      documentsBucketId: testResults.buckets.documentsBucket?.id || null,
      documentsBucketCreatedAt: testResults.buckets.documentsBucket?.created_at || null,
      documentsBucketUpdatedAt: testResults.buckets.documentsBucket?.updated_at || null
    };

    // Calculate overall health score
    const healthChecks = {
      bucketsListable: testResults.permissions.canList,
      documentsBucketExists: storageInfo.documentsBucketExists,
      canUpload: testResults.permissions.canUpload,
      canDownload: testResults.permissions.canDownload,
      testFileOperations: testResults.testFile.uploaded && testResults.testFile.downloaded && testResults.testFile.deleted,
      noErrors: testResults.buckets.errors.length === 0 && testResults.testFile.errors.length === 0
    };

    const healthScore = Math.round(
      (Object.values(healthChecks).filter(Boolean).length / Object.keys(healthChecks).length) * 100
    );

    const allErrors = [
      ...testResults.buckets.errors,
      ...testResults.permissions.errors,
      ...testResults.testFile.errors
    ];

    const result = {
      success: allErrors.length === 0 && storageInfo.documentsBucketExists,
      message: allErrors.length === 0 
        ? `Storage tests completed successfully. Health score: ${healthScore}%`
        : `Storage tests completed with issues: ${allErrors.join(', ')}`,
      healthScore,
      testResults,
      storageInfo,
      healthChecks,
      recommendations: [
        ...(storageInfo.documentsBucketExists ? [] : ['Create "documents" storage bucket in Supabase dashboard']),
        ...(testResults.permissions.canUpload ? [] : ['Check storage policies for upload permissions']),
        ...(testResults.permissions.canDownload ? [] : ['Check storage policies for download permissions']),
        ...(allErrors.length === 0 ? [] : ['Review error messages for specific storage issues']),
        'Ensure RLS policies allow authenticated users to access their own files',
        'Consider setting up proper file path structure: user_id/filename'
      ]
    };

    console.log('✅ Storage Test Result:', result);

    return NextResponse.json(result, { 
      status: allErrors.length === 0 ? 200 : 500,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });

  } catch (error) {
    console.error('❌ Storage Test Error:', error);
    
    return NextResponse.json({
      success: false,
      message: 'Storage test failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

// POST endpoint for testing file upload with actual file data
export async function POST(request: NextRequest) {
  try {
    console.log('🧪 Storage Upload Test with File Data');
    
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({
        success: false,
        message: 'No file provided for upload test',
        timestamp: new Date().toISOString()
      }, { status: 400 });
    }

    const testFileName = `upload-test-${Date.now()}-${file.name}`;
    const fileBuffer = await file.arrayBuffer();
    
    try {
      const { data: uploadData, error: uploadError } = await supabaseAdmin
        .storage
        .from('documents')
        .upload(`test/${testFileName}`, fileBuffer, {
          contentType: file.type,
          upsert: true
        });
      
      if (uploadError) {
        return NextResponse.json({
          success: false,
          message: `File upload test failed: ${uploadError.message}`,
          error: uploadError,
          timestamp: new Date().toISOString()
        }, { status: 500 });
      }

      // Get public URL for the uploaded file
      const { data: urlData } = supabaseAdmin
        .storage
        .from('documents')
        .getPublicUrl(`test/${testFileName}`);

      return NextResponse.json({
        success: true,
        message: 'File upload test successful',
        uploadData,
        publicUrl: urlData.publicUrl,
        fileInfo: {
          name: file.name,
          size: file.size,
          type: file.type,
          testFileName
        },
        timestamp: new Date().toISOString()
      }, { status: 200 });

    } catch (error) {
      return NextResponse.json({
        success: false,
        message: 'File upload test failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      }, { status: 500 });
    }

  } catch (error) {
    console.error('❌ Storage Upload Test Error:', error);
    
    return NextResponse.json({
      success: false,
      message: 'Storage upload test failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}