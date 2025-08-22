import axios from 'axios'
import FormData from 'form-data'

const BASE_URL = process.env.ADDIS_VERIFY_API_URL || 'https://addis-verify-service-570647851152.europe-west1.run.app'
const API_KEY = process.env.ADDIS_VERIFY_API_KEY || ''

export interface PublicSessionResponse {
  success: boolean
  data: any
  message?: string
}

export async function getPublicSession(sessionId: string, token: string): Promise<any> {
  const url = `${BASE_URL}/kyc/public/session/${encodeURIComponent(sessionId)}?token=${encodeURIComponent(token)}`
  const res = await axios.get(url, {
    headers: API_KEY ? { 'x-api-key': API_KEY } : undefined,
  })
  return res.data?.data ?? res.data
}

export type UploadedFile = { buffer: Buffer; originalname: string; mimetype: string }

export async function completePublicSession(
  sessionId: string,
  token: string,
  files: { front?: UploadedFile; back?: UploadedFile; selfie?: UploadedFile }
): Promise<any> {
  const url = `${BASE_URL}/kyc/public/complete/${encodeURIComponent(sessionId)}?token=${encodeURIComponent(token)}`
  const form = new FormData()
  if (files.front) form.append('front', files.front.buffer, { filename: files.front.originalname, contentType: files.front.mimetype })
  if (files.back) form.append('back', files.back.buffer, { filename: files.back.originalname, contentType: files.back.mimetype })
  if (files.selfie) form.append('selfie', files.selfie.buffer, { filename: files.selfie.originalname, contentType: files.selfie.mimetype })

  const res = await axios.post(url, form, {
    headers: {
      ...form.getHeaders(),
      ...(API_KEY ? { 'x-api-key': API_KEY } : {}),
    },
  })
  return res.data?.data ?? res.data
}
