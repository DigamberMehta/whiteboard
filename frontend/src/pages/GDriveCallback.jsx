import React, { useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

export default function GDriveCallback() {
  const [params] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    const status = params.get('status')
    const roomId = params.get('roomId')

    if (status === 'success') {
      toast.success('Google Drive connected successfully!')
    } else {
      toast.error('Failed to connect Google Drive: ' + (params.get('message') || 'Unknown error'))
    }
    
    // Go back to board if roomId exists, otherwise dashboard
    setTimeout(() => {
      if (roomId) {
        navigate(`/board/${roomId}`)
      } else {
        navigate('/dashboard')
      }
    }, 1500)
  }, [params, navigate])

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg text-txt">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-txt-secondary">Connecting Google Drive…</p>
      </div>
    </div>
  )
}
