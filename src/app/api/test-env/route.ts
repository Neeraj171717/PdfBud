import { NextRequest, NextResponse } from 'next/server';

// Test endpoint to verify environment variables are properly configured
export async function GET(request: NextRequest) {
  try {
    console.log('🧪 Environment Variables Test Endpoint Called');
    
    const envStatus = {
      timestamp: new Date().toISOString(),
      supabase: {
        url: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
        anonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        serviceRoleKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
        urlValue: process.env.NEXT_PUBLIC_SUPABASE_URL ? 'Present' : 'Missing',
      },
      openrouter: {
        apiKey: !!process.env.OPENROUTER_API_KEY,
        keyLength: process.env.OPENROUTER_API_KEY?.length || 0,
      },
      huggingface: {
        apiKey: !!process.env.HUGGINGFACE_API_KEY,
        model: process.env.HUGGINGFACE_EMBEDDING_MODEL || 'Not Set',
        keyLength: process.env.HUGGINGFACE_API_KEY?.length || 0,
      },
      nodeEnv: process.env.NODE_ENV,
      nextjsVersion: process.env.npm_package_version || 'Unknown',
    };

    // Check if all critical environment variables are present
    const criticalEnvVars = [
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      process.env.OPENROUTER_API_KEY,
      process.env.HUGGINGFACE_API_KEY,
      process.env.HUGGINGFACE_EMBEDDING_MODEL,
    ];

    const allEnvVarsPresent = criticalEnvVars.every(envVar => !!envVar);
    const missingEnvVars = [];
    
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) missingEnvVars.push('NEXT_PUBLIC_SUPABASE_URL');
    if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) missingEnvVars.push('NEXT_PUBLIC_SUPABASE_ANON_KEY');
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) missingEnvVars.push('SUPABASE_SERVICE_ROLE_KEY');
    if (!process.env.OPENROUTER_API_KEY) missingEnvVars.push('OPENROUTER_API_KEY');
    if (!process.env.HUGGINGFACE_API_KEY) missingEnvVars.push('HUGGINGFACE_API_KEY');
    if (!process.env.HUGGINGFACE_EMBEDDING_MODEL) missingEnvVars.push('HUGGINGFACE_EMBEDDING_MODEL');

    const result = {
      success: allEnvVarsPresent,
      message: allEnvVarsPresent 
        ? 'All environment variables are properly configured' 
        : `Missing environment variables: ${missingEnvVars.join(', ')}`,
      envStatus,
      missingEnvVars,
      recommendations: allEnvVarsPresent ? [] : [
        'Check your .env.local file',
        'Ensure all required environment variables are set',
        'Restart the development server after adding missing variables'
      ]
    };

    console.log('✅ Environment Variables Test Result:', result);

    return NextResponse.json(result, { 
      status: allEnvVarsPresent ? 200 : 400,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });

  } catch (error) {
    console.error('❌ Environment Variables Test Error:', error);
    
    return NextResponse.json({
      success: false,
      message: 'Environment variables test failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}