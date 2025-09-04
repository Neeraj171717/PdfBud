'use client'

import { AlertTriangle, ExternalLink, Copy, Check } from 'lucide-react'
import { useState } from 'react'

interface EnvSetupProps {
  missingVars: string[]
}

export function EnvSetup({ missingVars }: EnvSetupProps) {
  const [copiedVar, setCopiedVar] = useState<string | null>(null)

  const copyToClipboard = async (text: string, varName: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedVar(varName)
      setTimeout(() => setCopiedVar(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const envVarInfo = {
    'NEXT_PUBLIC_SUPABASE_URL': {
      name: 'Supabase URL',
      description: 'Your Supabase project URL',
      link: 'https://supabase.com/dashboard',
      example: 'https://your-project-id.supabase.co'
    },
    'NEXT_PUBLIC_SUPABASE_ANON_KEY': {
      name: 'Supabase Anon Key',
      description: 'Your Supabase anonymous/public key',
      link: 'https://supabase.com/dashboard',
      example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
    },
    'SUPABASE_SERVICE_ROLE_KEY': {
      name: 'Supabase Service Role Key',
      description: 'Your Supabase service role key (keep this secret!)',
      link: 'https://supabase.com/dashboard',
      example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
    },
    'OPENROUTER_API_KEY': {
      name: 'OpenRouter API Key',
      description: 'Your OpenRouter API key for AI functionality',
      link: 'https://openrouter.ai/keys',
      example: 'sk-or-v1-...'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-8">
          <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Environment Setup Required
          </h1>
          <p className="text-gray-600">
            Please configure the following environment variables to use PdfBud
          </p>
        </div>

        <div className="space-y-6">
          {missingVars.map((varName) => {
            const info = envVarInfo[varName as keyof typeof envVarInfo]
            if (!info) return null

            return (
              <div key={varName} className="border border-gray-200 rounded-lg p-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {info.name}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {info.description}
                    </p>
                  </div>
                  <a
                    href={info.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center text-blue-600 hover:text-blue-800 text-sm"
                  >
                    Get Key
                    <ExternalLink className="w-4 h-4 ml-1" />
                  </a>
                </div>

                <div className="bg-gray-50 rounded-md p-3">
                  <div className="flex items-center justify-between">
                    <code className="text-sm font-mono text-gray-800">
                      {varName}={info.example}
                    </code>
                    <button
                      onClick={() => copyToClipboard(`${varName}=${info.example}`, varName)}
                      className="flex items-center text-gray-500 hover:text-gray-700 text-sm"
                    >
                      {copiedVar === varName ? (
                        <>
                          <Check className="w-4 h-4 mr-1" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 mr-1" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-semibold text-blue-900 mb-2">Setup Instructions:</h4>
          <ol className="text-sm text-blue-800 space-y-1">
            <li>1. Update the <code className="bg-blue-100 px-1 rounded">.env.local</code> file in your project root</li>
            <li>2. Replace the placeholder values with your actual API keys</li>
            <li>3. Restart the development server</li>
            <li>4. Refresh this page</li>
          </ol>
        </div>

        <div className="mt-6 text-center">
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Check Configuration
          </button>
        </div>
      </div>
    </div>
  )
}