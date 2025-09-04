'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { AuthPage } from '@/components/auth/AuthPage'
import { Dashboard } from '@/components/Dashboard'
import { EnvSetup } from '@/components/EnvSetup'
import { Loader } from 'lucide-react'

// Check for required environment variables (client-side)
function checkEnvironmentVariables() {
  const clientVars = {
    'NEXT_PUBLIC_SUPABASE_URL': process.env.NEXT_PUBLIC_SUPABASE_URL,
    'NEXT_PUBLIC_SUPABASE_ANON_KEY': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  }

  const missingVars = Object.entries(clientVars)
    .filter(([key, value]) => {
      return !value || 
             value.includes('your_') || 
             value.includes('your-project-id') ||
             value.includes('_here')
    })
    .map(([key]) => key)

  // Note: We can't check server-side environment variables from the client
  // We assume they are configured if client vars are present
  // The actual server-side validation will happen when making API calls

  return missingVars
}

export default function Home() {
  const { user, loading } = useAuth()
  const [missingVars, setMissingVars] = useState<string[]>([])
  const [envChecked, setEnvChecked] = useState(false)

  // Check environment variables on client side only
  useEffect(() => {
    const vars = checkEnvironmentVariables()
    setMissingVars(vars)
    setEnvChecked(true)
  }, [])

  // Show loading while checking environment
  if (!envChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  // Show environment setup if variables are missing
  if (missingVars.length > 0) {
    return <EnvSetup missingVars={missingVars} />
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  if (!user) {
    return <AuthPage />
  }

  return <Dashboard />
}
