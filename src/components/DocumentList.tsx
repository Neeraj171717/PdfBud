'use client'

import { FileText, Clock, CheckCircle, AlertCircle, Loader } from 'lucide-react'
import { Database } from '@/lib/supabase'
import { formatDate, formatFileSize } from '@/lib/utils'
import { cn } from '@/lib/utils'

type Document = Database['public']['Tables']['documents']['Row']

interface DocumentListProps {
  documents: Document[]
  selectedDocument: Document | null
  onDocumentSelect: (document: Document) => void
}

function getStatusIcon(status: Document['status']) {
  switch (status) {
    case 'completed':
      return <CheckCircle className="w-4 h-4 text-green-500" />
    case 'processing':
      return <Loader className="w-4 h-4 text-blue-500 animate-spin" />
    case 'failed':
      return <AlertCircle className="w-4 h-4 text-red-500" />
    default:
      return <Clock className="w-4 h-4 text-yellow-500" />
  }
}

function getStatusText(status: Document['status']) {
  switch (status) {
    case 'completed':
      return 'Ready'
    case 'processing':
      return 'Processing...'
    case 'failed':
      return 'Failed'
    default:
      return 'Pending'
  }
}

export function DocumentList({ documents, selectedDocument, onDocumentSelect }: DocumentListProps) {
  if (documents.length === 0) {
    return (
      <div className="text-center py-8">
        <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-600 text-sm">
          No documents uploaded yet.
        </p>
        <p className="text-gray-500 text-xs mt-1">
          Upload your first PDF to get started.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {documents.map((document) => {
        const isSelected = selectedDocument?.id === document.id
        const canSelect = document.status === 'completed'
        
        return (
          <div
            key={document.id}
            onClick={() => canSelect && onDocumentSelect(document)}
            className={cn(
              "p-3 rounded-lg border transition-all duration-200",
              canSelect ? "cursor-pointer" : "cursor-not-allowed opacity-60",
              isSelected
                ? "border-blue-500 bg-blue-50 shadow-sm"
                : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
            )}
          >
            <div className="flex items-start space-x-3">
              <FileText className={cn(
                "w-5 h-5 mt-0.5 flex-shrink-0",
                isSelected ? "text-blue-600" : "text-gray-400"
              )} />
              
              <div className="flex-1 min-w-0">
                <h3 className={cn(
                  "text-sm font-medium truncate",
                  isSelected ? "text-blue-900" : "text-gray-900"
                )}>
                  {document.filename}
                </h3>
                
                <div className="flex items-center space-x-2 mt-1">
                  {getStatusIcon(document.status)}
                  <span className={cn(
                    "text-xs",
                    isSelected ? "text-blue-700" : "text-gray-600"
                  )}>
                    {getStatusText(document.status)}
                  </span>
                </div>
                
                <div className="flex items-center justify-between mt-2">
                  <span className={cn(
                    "text-xs",
                    isSelected ? "text-blue-600" : "text-gray-500"
                  )}>
                    {formatFileSize(document.file_size)}
                  </span>
                  
                  <span className={cn(
                    "text-xs",
                    isSelected ? "text-blue-600" : "text-gray-500"
                  )}>
                    {formatDate(document.created_at)}
                  </span>
                </div>
                
                {document.status === 'completed' && (
                  <div className={cn(
                    "text-xs mt-1",
                    isSelected ? "text-blue-600" : "text-gray-500"
                  )}>
                    Document processed
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}