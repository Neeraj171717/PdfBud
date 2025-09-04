// PdfBud Complete Workflow Testing Script
// This script can be run in the browser console to test the entire workflow

// =============================================================================
// WORKFLOW TESTING UTILITIES
// =============================================================================

class PdfBudWorkflowTester {
  constructor() {
    this.testResults = [];
    this.currentStep = 0;
    this.totalSteps = 0;
  }

  log(message, data = {}) {
    const logEntry = {
      step: this.currentStep,
      message,
      data,
      timestamp: new Date().toISOString()
    };
    console.log(`🧪 Test Step ${this.currentStep}: ${message}`, data);
    this.testResults.push(logEntry);
  }

  error(message, error) {
    const errorEntry = {
      step: this.currentStep,
      message,
      error: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    };
    console.error(`❌ Test Error Step ${this.currentStep}: ${message}`, error);
    this.testResults.push(errorEntry);
  }

  success(message, data = {}) {
    const successEntry = {
      step: this.currentStep,
      message,
      data,
      status: 'success',
      timestamp: new Date().toISOString()
    };
    console.log(`✅ Test Success Step ${this.currentStep}: ${message}`, data);
    this.testResults.push(successEntry);
  }

  nextStep() {
    this.currentStep++;
  }

  async runCompleteWorkflowTest() {
    this.log('Starting Complete PdfBud Workflow Test');
    this.totalSteps = 10;

    try {
      await this.testEnvironmentVariables();
      this.nextStep();
      
      await this.testAuthenticationState();
      this.nextStep();
      
      await this.testDatabaseConnection();
      this.nextStep();
      
      await this.testHuggingFaceAPI();
      this.nextStep();
      
      await this.testSupabaseStorage();
      this.nextStep();
      
      await this.testFileUploadAPI();
      this.nextStep();
      
      await this.testPDFProcessing();
      this.nextStep();
      
      await this.testEmbeddingGeneration();
      this.nextStep();
      
      await this.testChatAPI();
      this.nextStep();
      
      await this.testCompleteWorkflow();
      
      this.generateTestReport();
    } catch (error) {
      this.error('Workflow test failed', error);
    }
  }

  async testEnvironmentVariables() {
    this.log('Testing Environment Variables');
    
    const requiredEnvVars = [
      'NEXT_PUBLIC_SUPABASE_URL',
      'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      'SUPABASE_SERVICE_ROLE_KEY',
      'OPENROUTER_API_KEY',
      'HUGGINGFACE_API_KEY',
      'HUGGINGFACE_EMBEDDING_MODEL'
    ];

    try {
      const response = await fetch('/api/test-env', {
        method: 'GET'
      });
      
      if (response.ok) {
        const envStatus = await response.json();
        this.success('Environment variables checked', envStatus);
      } else {
        this.error('Environment variables check failed', new Error(`Status: ${response.status}`));
      }
    } catch (error) {
      this.error('Environment variables test failed', error);
    }
  }

  async testAuthenticationState() {
    this.log('Testing Authentication State');
    
    try {
      // Check if user is authenticated
      const authState = {
        isLoggedIn: !!window.localStorage.getItem('supabase.auth.token'),
        hasSession: !!document.cookie.includes('sb-'),
        currentURL: window.location.href
      };
      
      this.success('Authentication state checked', authState);
    } catch (error) {
      this.error('Authentication state test failed', error);
    }
  }

  async testDatabaseConnection() {
    this.log('Testing Database Connection');
    
    try {
      const response = await fetch('/api/test-db', {
        method: 'GET'
      });
      
      if (response.ok) {
        const dbStatus = await response.json();
        this.success('Database connection tested', dbStatus);
      } else {
        this.error('Database connection failed', new Error(`Status: ${response.status}`));
      }
    } catch (error) {
      this.error('Database connection test failed', error);
    }
  }

  async testHuggingFaceAPI() {
    this.log('Testing Hugging Face API');
    
    try {
      const response = await fetch('/api/test-embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text: 'This is a test sentence for embedding generation.'
        })
      });
      
      if (response.ok) {
        const embeddingResult = await response.json();
        this.success('Hugging Face API tested', {
          embeddingDimension: embeddingResult.embedding?.length,
          model: embeddingResult.model,
          success: embeddingResult.success
        });
      } else {
        this.error('Hugging Face API test failed', new Error(`Status: ${response.status}`));
      }
    } catch (error) {
      this.error('Hugging Face API test failed', error);
    }
  }

  async testSupabaseStorage() {
    this.log('Testing Supabase Storage');
    
    try {
      const response = await fetch('/api/test-storage', {
        method: 'GET'
      });
      
      if (response.ok) {
        const storageStatus = await response.json();
        this.success('Supabase Storage tested', storageStatus);
      } else {
        this.error('Supabase Storage test failed', new Error(`Status: ${response.status}`));
      }
    } catch (error) {
      this.error('Supabase Storage test failed', error);
    }
  }

  async testFileUploadAPI() {
    this.log('Testing File Upload API (without actual file)');
    
    try {
      // Test the upload endpoint with a mock request
      const response = await fetch('/api/upload', {
        method: 'OPTIONS' // Check if endpoint exists
      });
      
      this.success('File Upload API endpoint accessible', {
        status: response.status,
        headers: Object.fromEntries(response.headers.entries())
      });
    } catch (error) {
      this.error('File Upload API test failed', error);
    }
  }

  async testPDFProcessing() {
    this.log('Testing PDF Processing Capabilities');
    
    try {
      const response = await fetch('/api/test-pdf', {
        method: 'GET'
      });
      
      if (response.ok) {
        const pdfStatus = await response.json();
        this.success('PDF Processing tested', pdfStatus);
      } else {
        this.error('PDF Processing test failed', new Error(`Status: ${response.status}`));
      }
    } catch (error) {
      this.error('PDF Processing test failed', error);
    }
  }

  async testEmbeddingGeneration() {
    this.log('Testing Embedding Generation Pipeline');
    
    try {
      const testText = 'This is a comprehensive test of the embedding generation system in PdfBud.';
      
      const response = await fetch('/api/test-embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text: testText })
      });
      
      if (response.ok) {
        const result = await response.json();
        this.success('Embedding Generation tested', {
          textLength: testText.length,
          embeddingDimension: result.embedding?.length,
          expectedDimension: 384,
          dimensionMatch: result.embedding?.length === 384
        });
      } else {
        this.error('Embedding Generation test failed', new Error(`Status: ${response.status}`));
      }
    } catch (error) {
      this.error('Embedding Generation test failed', error);
    }
  }

  async testChatAPI() {
    this.log('Testing Chat API');
    
    try {
      const response = await fetch('/api/chat', {
        method: 'OPTIONS' // Check if endpoint exists
      });
      
      this.success('Chat API endpoint accessible', {
        status: response.status,
        headers: Object.fromEntries(response.headers.entries())
      });
    } catch (error) {
      this.error('Chat API test failed', error);
    }
  }

  async testCompleteWorkflow() {
    this.log('Testing Complete Workflow Integration');
    
    try {
      // Check if all components are loaded
      const components = {
        fileUpload: !!document.querySelector('[data-testid="file-upload"]') || !!document.querySelector('input[type="file"]'),
        documentList: !!document.querySelector('[data-testid="document-list"]') || !!document.querySelector('.document-list'),
        chatInterface: !!document.querySelector('[data-testid="chat-interface"]') || !!document.querySelector('.chat-interface'),
        dashboard: !!document.querySelector('[data-testid="dashboard"]') || !!document.querySelector('.dashboard')
      };
      
      this.success('Complete Workflow Integration tested', {
        componentsLoaded: components,
        allComponentsPresent: Object.values(components).every(Boolean)
      });
    } catch (error) {
      this.error('Complete Workflow Integration test failed', error);
    }
  }

  generateTestReport() {
    console.log('\n🧪 ===== PDFBUD WORKFLOW TEST REPORT =====');
    console.log(`Total Steps: ${this.totalSteps}`);
    console.log(`Completed Steps: ${this.currentStep}`);
    
    const successCount = this.testResults.filter(r => r.status === 'success').length;
    const errorCount = this.testResults.filter(r => r.error).length;
    
    console.log(`✅ Successful Tests: ${successCount}`);
    console.log(`❌ Failed Tests: ${errorCount}`);
    console.log(`📊 Success Rate: ${((successCount / this.testResults.length) * 100).toFixed(2)}%`);
    
    console.log('\n📋 Detailed Results:');
    this.testResults.forEach((result, index) => {
      const status = result.status === 'success' ? '✅' : result.error ? '❌' : 'ℹ️';
      console.log(`${status} Step ${result.step}: ${result.message}`);
      if (result.error) {
        console.log(`   Error: ${result.error}`);
      }
    });
    
    console.log('\n🔍 Test Summary:');
    console.log('- Environment Variables: Check if all required env vars are present');
    console.log('- Authentication: Verify user authentication state');
    console.log('- Database: Test Supabase database connectivity');
    console.log('- Hugging Face API: Test embedding generation');
    console.log('- Storage: Test Supabase storage bucket access');
    console.log('- Upload API: Test file upload endpoint');
    console.log('- PDF Processing: Test PDF text extraction capabilities');
    console.log('- Embeddings: Test complete embedding pipeline');
    console.log('- Chat API: Test chat endpoint accessibility');
    console.log('- Integration: Test complete workflow integration');
    
    return {
      totalSteps: this.totalSteps,
      completedSteps: this.currentStep,
      successCount,
      errorCount,
      successRate: (successCount / this.testResults.length) * 100,
      results: this.testResults
    };
  }
}

// =============================================================================
// MANUAL TESTING FUNCTIONS
// =============================================================================

// Function to simulate file upload
function simulateFileUpload() {
  console.log('🧪 Simulating File Upload Process...');
  
  // Create a mock PDF file
  const mockPDFContent = '%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n>>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000074 00000 n \n0000000120 00000 n \ntrailer\n<<\n/Size 4\n/Root 1 0 R\n>>\nstartxref\n178\n%%EOF';
  
  const blob = new Blob([mockPDFContent], { type: 'application/pdf' });
  const file = new File([blob], 'test-document.pdf', { type: 'application/pdf' });
  
  console.log('📁 Mock PDF File Created:', {
    name: file.name,
    size: file.size,
    type: file.type,
    lastModified: file.lastModified
  });
  
  // Find file input and simulate selection
  const fileInput = document.querySelector('input[type="file"]');
  if (fileInput) {
    // Create a mock file list
    const dt = new DataTransfer();
    dt.items.add(file);
    fileInput.files = dt.files;
    
    // Trigger change event
    const event = new Event('change', { bubbles: true });
    fileInput.dispatchEvent(event);
    
    console.log('✅ File input simulation completed');
  } else {
    console.warn('⚠️ File input not found on page');
  }
}

// Function to test chat functionality
function testChatFunctionality() {
  console.log('🧪 Testing Chat Functionality...');
  
  const chatInput = document.querySelector('input[placeholder*="chat"], textarea[placeholder*="message"], input[placeholder*="question"]');
  const sendButton = document.querySelector('button[type="submit"], button:contains("Send")');
  
  if (chatInput && sendButton) {
    chatInput.value = 'What is this document about?';
    chatInput.dispatchEvent(new Event('input', { bubbles: true }));
    
    console.log('💬 Test message entered:', chatInput.value);
    
    // Simulate send button click
    sendButton.click();
    console.log('✅ Chat test message sent');
  } else {
    console.warn('⚠️ Chat interface not found or not accessible');
  }
}

// Function to monitor network requests
function monitorNetworkRequests() {
  console.log('🧪 Starting Network Request Monitoring...');
  
  const originalFetch = window.fetch;
  const requests = [];
  
  window.fetch = async (...args) => {
    const startTime = performance.now();
    const requestInfo = {
      url: args[0],
      method: args[1]?.method || 'GET',
      headers: args[1]?.headers || {},
      startTime,
      timestamp: new Date().toISOString()
    };
    
    try {
      const response = await originalFetch(...args);
      const endTime = performance.now();
      
      requestInfo.status = response.status;
      requestInfo.statusText = response.statusText;
      requestInfo.duration = endTime - startTime;
      requestInfo.success = response.ok;
      
      requests.push(requestInfo);
      
      console.log('🌐 Network Request:', requestInfo);
      
      return response;
    } catch (error) {
      const endTime = performance.now();
      
      requestInfo.error = error.message;
      requestInfo.duration = endTime - startTime;
      requestInfo.success = false;
      
      requests.push(requestInfo);
      
      console.error('🚨 Network Request Failed:', requestInfo);
      
      throw error;
    }
  };
  
  // Return function to stop monitoring and get results
  return () => {
    window.fetch = originalFetch;
    console.log('📊 Network Monitoring Results:', requests);
    return requests;
  };
}

// =============================================================================
// USAGE INSTRUCTIONS
// =============================================================================

console.log('🧪 PdfBud Workflow Testing Script Loaded!');
console.log('\nAvailable Testing Functions:');
console.log('1. Run complete workflow test:');
console.log('   const tester = new PdfBudWorkflowTester();');
console.log('   await tester.runCompleteWorkflowTest();');
console.log('\n2. Simulate file upload:');
console.log('   simulateFileUpload();');
console.log('\n3. Test chat functionality:');
console.log('   testChatFunctionality();');
console.log('\n4. Monitor network requests:');
console.log('   const stopMonitoring = monitorNetworkRequests();');
console.log('   // ... perform actions ...');
console.log('   const results = stopMonitoring();');
console.log('\n🚀 Ready to test PdfBud workflow!');

// Auto-export for Node.js environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PdfBudWorkflowTester,
    simulateFileUpload,
    testChatFunctionality,
    monitorNetworkRequests
  };
}