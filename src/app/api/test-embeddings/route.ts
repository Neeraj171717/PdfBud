import { NextRequest, NextResponse } from 'next/server';
import { generateEmbeddings } from '@/lib/openrouter';

// Test endpoint to verify Hugging Face embeddings API
export async function POST(request: NextRequest) {
  try {
    console.log('🧪 Hugging Face Embeddings Test Endpoint Called');
    
    const { text } = await request.json();
    
    if (!text || typeof text !== 'string') {
      return NextResponse.json({
        success: false,
        message: 'Text parameter is required and must be a string',
        timestamp: new Date().toISOString()
      }, { status: 400 });
    }

    const testResults = {
      timestamp: new Date().toISOString(),
      input: {
        text: text,
        textLength: text.length,
        textPreview: text.substring(0, 100) + (text.length > 100 ? '...' : '')
      },
      config: {
        model: process.env.HUGGINGFACE_EMBEDDING_MODEL,
        apiKeyPresent: !!process.env.HUGGINGFACE_API_KEY,
        apiKeyLength: process.env.HUGGINGFACE_API_KEY?.length || 0
      },
      embedding: null,
      performance: {
        startTime: Date.now(),
        endTime: null,
        duration: null
      },
      errors: []
    };

    console.log('🤖 Testing Hugging Face API with:', {
      textLength: text.length,
      model: process.env.HUGGINGFACE_EMBEDDING_MODEL,
      apiKeyPresent: !!process.env.HUGGINGFACE_API_KEY
    });

    try {
      // Test embedding generation
      const embedding = await generateEmbeddings(text);
      testResults.performance.endTime = Date.now();
      testResults.performance.duration = testResults.performance.endTime - testResults.performance.startTime;

      if (embedding && Array.isArray(embedding)) {
        testResults.embedding = {
          dimension: embedding.length,
          expectedDimension: 384,
          dimensionMatch: embedding.length === 384,
          firstFewValues: embedding.slice(0, 5),
          lastFewValues: embedding.slice(-5),
          magnitude: Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0)),
          averageValue: embedding.reduce((sum, val) => sum + val, 0) / embedding.length,
          minValue: Math.min(...embedding),
          maxValue: Math.max(...embedding),
          hasNaN: embedding.some(val => isNaN(val)),
          hasInfinity: embedding.some(val => !isFinite(val))
        };

        console.log('✨ Embedding generated successfully:', {
          dimension: embedding.length,
          magnitude: testResults.embedding.magnitude,
          performance: testResults.performance.duration + 'ms'
        });
      } else {
        testResults.errors.push('Invalid embedding format: expected array');
      }

    } catch (error) {
      testResults.performance.endTime = Date.now();
      testResults.performance.duration = testResults.performance.endTime - testResults.performance.startTime;
      testResults.errors.push(`Embedding generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      console.error('❌ Embedding generation failed:', error);
    }

    // Additional API health checks
    const healthChecks = {
      apiKeyValid: !!process.env.HUGGINGFACE_API_KEY && process.env.HUGGINGFACE_API_KEY.length > 10,
      modelConfigured: !!process.env.HUGGINGFACE_EMBEDDING_MODEL,
      embeddingGenerated: !!testResults.embedding,
      correctDimension: testResults.embedding?.dimensionMatch || false,
      noErrors: testResults.errors.length === 0,
      performanceAcceptable: (testResults.performance.duration || 0) < 10000 // Less than 10 seconds
    };

    const healthScore = Math.round(
      (Object.values(healthChecks).filter(Boolean).length / Object.keys(healthChecks).length) * 100
    );

    const result = {
      success: testResults.errors.length === 0 && !!testResults.embedding,
      message: testResults.errors.length === 0 
        ? `Hugging Face embeddings test successful. Health score: ${healthScore}%`
        : `Hugging Face embeddings test failed: ${testResults.errors.join(', ')}`,
      healthScore,
      testResults,
      healthChecks,
      recommendations: [
        ...(healthChecks.apiKeyValid ? [] : ['Check HUGGINGFACE_API_KEY in environment variables']),
        ...(healthChecks.modelConfigured ? [] : ['Set HUGGINGFACE_EMBEDDING_MODEL in environment variables']),
        ...(healthChecks.correctDimension ? [] : ['Verify model returns 384-dimensional embeddings']),
        ...(healthChecks.performanceAcceptable ? [] : ['API response time is slow, check network connection']),
        ...(testResults.errors.length === 0 ? [] : ['Review error messages for specific API issues'])
      ]
    };

    console.log('✅ Hugging Face Embeddings Test Result:', result);

    return NextResponse.json(result, { 
      status: testResults.errors.length === 0 ? 200 : 500,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });

  } catch (error) {
    console.error('❌ Hugging Face Embeddings Test Error:', error);
    
    return NextResponse.json({
      success: false,
      message: 'Hugging Face embeddings test failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

// GET endpoint for basic API health check
export async function GET(request: NextRequest) {
  try {
    const healthStatus = {
      timestamp: new Date().toISOString(),
      huggingface: {
        apiKeyPresent: !!process.env.HUGGINGFACE_API_KEY,
        modelConfigured: !!process.env.HUGGINGFACE_EMBEDDING_MODEL,
        model: process.env.HUGGINGFACE_EMBEDDING_MODEL || 'Not configured',
        expectedDimension: 384
      },
      endpoint: {
        available: true,
        methods: ['GET', 'POST'],
        description: 'Hugging Face embeddings test endpoint'
      }
    };

    return NextResponse.json({
      success: true,
      message: 'Hugging Face embeddings test endpoint is available',
      healthStatus,
      usage: {
        method: 'POST',
        body: { text: 'Your text to embed' },
        description: 'Send text to test embedding generation'
      }
    }, { status: 200 });

  } catch (error) {
    return NextResponse.json({
      success: false,
      message: 'Health check failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}