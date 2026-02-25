import { google } from 'googleapis'
import User from '../models/User.js'

function getOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI,
  )
}

// ─── Generate OAuth URL ──────────────────────────────────────────────────────
export const getAuthUrl = (req, res) => {
  const { roomId } = req.query
  const oauth2Client = getOAuth2Client()

  const scopes = [
    'https://www.googleapis.com/auth/drive.file',   // Only files created by app
  ]

  // Encode user's JWT token AND roomId in state
  const state = Buffer.from(JSON.stringify({ userId: req.userId, roomId })).toString('base64')

  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
    prompt: 'consent',
    state,
  })

  res.json({ url })
}

// ─── OAuth Callback ──────────────────────────────────────────────────────────
export const handleCallback = async (req, res) => {
  try {
    const { code, state } = req.query

    // Decode state
    const { userId, roomId } = JSON.parse(Buffer.from(state, 'base64').toString())

    const oauth2Client = getOAuth2Client()
    const { tokens } = await oauth2Client.getToken(code)
    oauth2Client.setCredentials(tokens)

    // Create a "Whiteboard" folder in Drive (rest of the logic remains same)
    const drive = google.drive({ version: 'v3', auth: oauth2Client })
    let folderId = ''

    const folderSearch = await drive.files.list({
      q: "name='Whiteboard App' and mimeType='application/vnd.google-apps.folder' and trashed=false",
      fields: 'files(id, name)',
      spaces: 'drive',
    })

    if (folderSearch.data.files.length > 0) {
      folderId = folderSearch.data.files[0].id
    } else {
      const folder = await drive.files.create({
        requestBody: {
          name: 'Whiteboard App',
          mimeType: 'application/vnd.google-apps.folder',
        },
        fields: 'id',
      })
      folderId = folder.data.id
    }

    await User.findByIdAndUpdate(userId, {
      'gdrive.connected': true,
      'gdrive.accessToken': tokens.access_token,
      'gdrive.refreshToken': tokens.refresh_token || '',
      'gdrive.tokenExpiry': tokens.expiry_date ? new Date(tokens.expiry_date) : null,
      'gdrive.folderId': folderId,
    })

    // Redirect back to frontend with success and roomId if present
    const redirectUrl = roomId 
      ? `${process.env.CLIENT_URL}/gdrive-callback?status=success&roomId=${roomId}`
      : `${process.env.CLIENT_URL}/gdrive-callback?status=success`
    
    res.redirect(redirectUrl)
  } catch (err) {
    console.error('Google OAuth callback error:', err)
    res.redirect(`${process.env.CLIENT_URL}/gdrive-callback?status=error&message=${encodeURIComponent(err.message)}`)
  }
}

// ─── Check Drive Status ──────────────────────────────────────────────────────
export const getStatus = async (req, res) => {
  try {
    const user = await User.findById(req.userId)
    res.json({
      connected: user?.gdrive?.connected || false,
      folderId: user?.gdrive?.folderId || null,
    })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
}

// ─── Disconnect Google Drive ─────────────────────────────────────────────────
export const disconnect = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.userId, {
      'gdrive.connected': false,
      'gdrive.accessToken': '',
      'gdrive.refreshToken': '',
      'gdrive.tokenExpiry': null,
      'gdrive.folderId': '',
    })
    res.json({ message: 'Google Drive disconnected' })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
}

// ─── Helper: get authenticated drive client ──────────────────────────────────
async function getAuthenticatedDrive(userId) {
  const user = await User.findById(userId).select('+gdrive.accessToken +gdrive.refreshToken +gdrive.tokenExpiry')
  if (!user?.gdrive?.connected) throw new Error('Google Drive not connected')

  const oauth2Client = getOAuth2Client()
  oauth2Client.setCredentials({
    access_token: user.gdrive.accessToken,
    refresh_token: user.gdrive.refreshToken,
    expiry_date: user.gdrive.tokenExpiry?.getTime(),
  })

  // Auto-refresh token
  oauth2Client.on('tokens', async (tokens) => {
    const updates = { 'gdrive.accessToken': tokens.access_token }
    if (tokens.refresh_token) updates['gdrive.refreshToken'] = tokens.refresh_token
    if (tokens.expiry_date) updates['gdrive.tokenExpiry'] = new Date(tokens.expiry_date)
    await User.findByIdAndUpdate(userId, updates)
  })

  return {
    drive: google.drive({ version: 'v3', auth: oauth2Client }),
    folderId: user.gdrive.folderId,
  }
}

// ─── Save whiteboard to Google Drive ─────────────────────────────────────────
export const saveToGDrive = async (req, res) => {
  try {
    const { roomId, fileName, imageData } = req.body // imageData = base64 PNG

    if (!imageData) return res.status(400).json({ message: 'No image data provided' })

    const { drive, folderId } = await getAuthenticatedDrive(req.userId)

    // Convert base64 to buffer
    const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '')
    const buffer = Buffer.from(base64Data, 'base64')

    const finalName = fileName || `whiteboard_${roomId}_${Date.now()}.png`

    // Check if file with same roomId tag already exists (update instead of creating new)
    const existingSearch = await drive.files.list({
      q: `name contains 'whiteboard_${roomId}' and '${folderId}' in parents and trashed=false`,
      fields: 'files(id, name)',
      spaces: 'drive',
    })

    let fileId = ''
    const { Readable } = await import('stream')

    if (existingSearch.data.files.length > 0) {
      // Update existing file
      fileId = existingSearch.data.files[0].id
      await drive.files.update({
        fileId,
        media: {
          mimeType: 'image/png',
          body: Readable.from(buffer),
        },
      })
    } else {
      // Create new file
      const file = await drive.files.create({
        requestBody: {
          name: finalName,
          parents: [folderId],
        },
        media: {
          mimeType: 'image/png',
          body: Readable.from(buffer),
        },
        fields: 'id, webViewLink',
      })
      fileId = file.data.id
    }

    res.json({
      message: 'Saved to Google Drive',
      fileId,
    })
  } catch (err) {
    console.error('Save to GDrive error:', err)
    if (err.message === 'Google Drive not connected') {
      return res.status(401).json({ message: 'Google Drive not connected. Please connect first.' })
    }
    res.status(500).json({ message: 'Failed to save to Google Drive' })
  }
}
