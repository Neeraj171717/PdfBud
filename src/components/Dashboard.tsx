'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { FileUpload } from './FileUpload'
import { ChatInterface } from './ChatInterface'
import { DocumentList } from './DocumentList'
import { supabase } from '@/lib/supabase'
import { Database } from '@/lib/supabase'
import { LogOut, FileText, MessageSquare } from 'lucide-react'

type Document = Database['public']['Tables']['documents']['Row']
type ChatSession = Database['public']['Tables']['chat_sessions']['Row']

export function Dashboard() {
  const { user, signOut } = useAuth()
  const [documents, setDocuments] = useState<Document[]>([])
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null)
  const [currentSession, setCurrentSession] = useState<ChatSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'upload' | 'chat'>('upload')

  useEffect(() => {
    if (user) {
      loadDocuments()
    }
  }, [user])

  const loadDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setDocuments(data || [])
    } catch (error) {
      console.error('Error loading documents:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDocumentSelect = async (document: Document) => {
    setSelectedDocument(document)
    setActiveTab('chat')
    
    // Load or create chat session for this document
    try {
      const { data: existingSessions, error } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('user_id', user?.id)
        .eq('document_id', document.id)
        .order('created_at', { ascending: false })
        .limit(1)

      if (error) throw error

      if (existingSessions && existingSessions.length > 0) {
        setCurrentSession(existingSessions[0])
      } else {
        // Create new session
        const { data: newSession, error: sessionError } = await supabase
          .from('chat_sessions')
          .insert({
            user_id: user?.id!,
            document_id: document.id,
            title: `Chat with ${document.filename}`
          })
          .select()
          .single()

        if (sessionError) throw sessionError
        setCurrentSession(newSession)
      }
    } catch (error) {
      console.error('Error handling document selection:', error)
    }
  }

  const handleDocumentUploaded = (newDocument: Document) => {
    setDocuments(prev => [newDocument, ...prev])
    handleDocumentSelect(newDocument)
  }

  const handleSignOut = async () => {
    await signOut()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your documents...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">PdfBud</h1>
              <span className="ml-3 text-sm text-gray-500">AI Document Analysis</span>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">Welcome, {user?.email}</span>
              <button
                onClick={handleSignOut}
                className="flex items-center px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Documents</h2>
              <DocumentList
                documents={documents}
                selectedDocument={selectedDocument}
                onDocumentSelect={handleDocumentSelect}
              />
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Tab Navigation */}
            <div className="bg-white rounded-lg shadow-sm mb-6">
              <div className="border-b border-gray-200">
                <nav className="-mb-px flex">
                  <button
                    onClick={() => setActiveTab('upload')}
                    className={`py-4 px-6 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === 'upload'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <FileText className="w-4 h-4 inline mr-2" />
                    Upload Document
                  </button>
                  <button
                    onClick={() => setActiveTab('chat')}
                    disabled={!selectedDocument}
                    className={`py-4 px-6 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === 'chat' && selectedDocument
                        ? 'border-blue-500 text-blue-600'
                        : selectedDocument
                        ? 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        : 'border-transparent text-gray-300 cursor-not-allowed'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4 inline mr-2" />
                    Chat with Document
                  </button>
                </nav>
              </div>

              <div className="p-6">
                {activeTab === 'upload' && (
                  <FileUpload onDocumentUploaded={handleDocumentUploaded} />
                )}
                
                {activeTab === 'chat' && selectedDocument && currentSession && (
                  <ChatInterface
                    document={selectedDocument}
                    session={currentSession}
                  />
                )}
                
                {activeTab === 'chat' && !selectedDocument && (
                  <div className="text-center py-12">
                    <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No Document Selected
                    </h3>
                    <p className="text-gray-600">
                      Select a document from the sidebar or upload a new one to start chatting.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}