'use client'

import { useState, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Database } from '@/lib/supabase'
import { validatePDFFile, formatFileSize } from '@/lib/pdf-utils'
import { Upload, FileText, X, CheckCircle, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

type Document = Database['public']['Tables']['documents']['Row']

interface FileUploadProps {
  onDocumentUploaded: (document: Document) => void
}

interface UploadState {
  file: File | null
  uploading: boolean
  progress: number
  error: string | null
  success: boolean
}

export function FileUpload({ onDocumentUploaded }: FileUploadProps) {
  const { user } = useAuth()
  const [uploadState, setUploadState] = useState<UploadState>({
    file: null,
    uploading: false,
    progress: 0,
    error: null,
    success: false
  })
  const [dragActive, setDragActive] = useState(false)

  const resetUploadState = () => {
    setUploadState({
      file: null,
      uploading: false,
      progress: 0,
      error: null,
      success: false
    })
  }

  const handleFileSelect = useCallback((file: File) => {
    if (!validatePDFFile(file)) {
      setUploadState(prev => ({
        ...prev,
        error: 'Please select a valid PDF file.',
        file: null
      }))
      return
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      setUploadState(prev => ({
        ...prev,
        error: 'File size must be less than 10MB.',
        file: null
      }))
      return
    }

    setUploadState(prev => ({
      ...prev,
      file,
      error: null,
      success: false
    }))
  }, [])

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }, [handleFileSelect])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }, [handleFileSelect])

  const uploadFile = async () => {
    if (!uploadState.file || !user) return

    setUploadState(prev => ({ ...prev, uploading: true, progress: 0, error: null }))

    try {
      // Create FormData for file upload
      const formData = new FormData()
      formData.append('file', uploadState.file)
      formData.append('userId', user.id)

      setUploadState(prev => ({ ...prev, progress: 25 }))

      // Upload file using the upload API route
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })

      setUploadState(prev => ({ ...prev, progress: 75 }))

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Upload failed')
      }

      const result = await response.json()
      
      setUploadState(prev => ({ ...prev, progress: 100, success: true, uploading: false }))
      onDocumentUploaded(result.document)

      // Reset after success
      setTimeout(() => {
        resetUploadState()
      }, 2000)

    } catch (error) {
      console.error('Upload error:', error)
      setUploadState(prev => ({
        ...prev,
        uploading: false,
        progress: 0,
        error: error instanceof Error ? error.message : 'Upload failed. Please try again.'
      }))
    }
  }

  const removeFile = () => {
    setUploadState(prev => ({ ...prev, file: null, error: null }))
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Upload PDF Document
        </h2>
        <p className="text-gray-600">
          Upload a PDF file to start analyzing it with AI
        </p>
      </div>

      {/* File Drop Zone */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={cn(
          "relative border-2 border-dashed rounded-lg p-8 text-center transition-colors",
          dragActive
            ? "border-blue-500 bg-blue-50"
            : "border-gray-300 hover:border-gray-400"
        )}
      >
        <input
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleInputChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          disabled={uploadState.uploading}
        />
        
        <div className="space-y-4">
          <Upload className={cn(
            "w-12 h-12 mx-auto",
            dragActive ? "text-blue-500" : "text-gray-400"
          )} />
          
          <div>
            <p className="text-lg font-medium text-gray-900">
              {dragActive ? 'Drop your PDF here' : 'Choose a PDF file or drag it here'}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Maximum file size: 10MB
            </p>
          </div>
        </div>
      </div>

      {/* Selected File */}
      {uploadState.file && (
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <FileText className="w-8 h-8 text-red-500" />
              <div>
                <p className="font-medium text-gray-900">{uploadState.file.name}</p>
                <p className="text-sm text-gray-500">{formatFileSize(uploadState.file.size)}</p>
              </div>
            </div>
            
            {!uploadState.uploading && (
              <button
                onClick={removeFile}
                className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Progress Bar */}
      {uploadState.uploading && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Uploading...</span>
            <span className="text-gray-600">{uploadState.progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadState.progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Error Message */}
      {uploadState.error && (
        <div className="flex items-center space-x-2 p-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <p className="text-red-700 text-sm">{uploadState.error}</p>
        </div>
      )}

      {/* Success Message */}
      {uploadState.success && (
        <div className="flex items-center space-x-2 p-4 bg-green-50 border border-green-200 rounded-lg">
          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
          <p className="text-green-700 text-sm">
            File uploaded successfully! Processing will begin shortly.
          </p>
        </div>
      )}

      {/* Upload Button */}
      {uploadState.file && !uploadState.uploading && !uploadState.success && (
        <button
          onClick={uploadFile}
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors"
        >
          Upload and Process Document
        </button>
      )}
    </div>
  )
}