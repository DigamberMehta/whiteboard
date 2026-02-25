import { Router } from 'express'
import { getAuthUrl, handleCallback, getStatus, disconnect, saveToGDrive } from '../controllers/gdriveController.js'
import auth from '../middleware/auth.js'

const router = Router()

// OAuth flow
router.get('/auth-url',    auth, getAuthUrl)       // GET /api/gdrive/auth-url
router.get('/callback',    handleCallback)          // GET /auth/google/callback (no auth middleware — user returns from Google)

// Status & management
router.get('/status',      auth, getStatus)         // GET /api/gdrive/status
router.delete('/disconnect', auth, disconnect)       // DELETE /api/gdrive/disconnect

// Save whiteboard
router.post('/save',       auth, saveToGDrive)      // POST /api/gdrive/save

export default router
