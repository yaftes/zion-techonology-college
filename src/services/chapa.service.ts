import type { ChapaTransaction, ChapaConfig } from '@/types'

const CHAPA_BASE_URL = 'https://api.chapa.co/v1'

export interface InitiatePaymentParams {
  amount: number
  currency: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  txRef: string
  callbackUrl?: string
  returnUrl?: string
  customization?: {
    title?: string
    description?: string
    logo?: string
  }
}

export interface ChapaInitiateResponse {
  message: string
  status: 'success' | 'failed'
  data: {
    checkout_url: string
    reference?: string
  }
}

export interface ChapaVerifyResponse {
  message: string
  status: 'success' | 'failed'
  data: {
    first_name: string
    last_name: string
    email: string
    currency: string
    amount: string
    charge: string
    mode: string
    method: string
    type: string
    status: 'success' | 'failed' | 'pending'
    reference: string
    tx_ref: string
    customization: {
      title: string
      description: string
      logo: string | null
    }
    meta: null | any
    created_at: string
    updated_at: string
  }
}

class ChapaService {
  private config: ChapaConfig

  constructor(config: ChapaConfig) {
    this.config = config
  }

  static generateTxRef(): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 9)
    return `ZTC-${timestamp}-${random}`.toUpperCase()
  }

  async initiatePayment(params: InitiatePaymentParams): Promise<ChapaInitiateResponse> {
    if (!this.config.enabled) {
      throw new Error('Chapa payment gateway is not enabled')
    }

    const secretKey = this.config.secretKey
    if (!secretKey) {
      throw new Error('Chapa secret key is not configured')
    }

    const payload = {
      amount: params.amount.toString(),
      currency: params.currency,
      email: params.email,
      first_name: params.firstName,
      last_name: params.lastName,
      phone_number: params.phone,
      tx_ref: params.txRef,
      callback_url: params.callbackUrl || this.config.callbackUrl,
      return_url: params.returnUrl || this.config.returnUrl,
      customization: {
        title: params.customization?.title || 'Zion Technology College',
        description: params.customization?.description || 'Payment for college fees',
        logo: params.customization?.logo,
      },
    }

    try {
      const response = await fetch(`${CHAPA_BASE_URL}/transaction/initialize`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Unknown error' }))
        throw new Error(error.message || `HTTP ${response.status}`)
      }

      const data: ChapaInitiateResponse = await response.json()
      
      if (data.status !== 'success') {
        throw new Error(data.message || 'Failed to initiate payment')
      }

      return data
    } catch (error) {
      console.error('Chapa initiate payment error:', error)
      throw new Error(error instanceof Error ? error.message : 'Failed to initiate payment')
    }
  }

  async verifyPayment(txRef: string): Promise<ChapaVerifyResponse> {
    if (!this.config.enabled) {
      throw new Error('Chapa payment gateway is not enabled')
    }

    const secretKey = this.config.secretKey
    if (!secretKey) {
      throw new Error('Chapa secret key is not configured')
    }

    try {
      const response = await fetch(`${CHAPA_BASE_URL}/transaction/verify/${txRef}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${secretKey}`,
        },
      })

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Unknown error' }))
        throw new Error(error.message || `HTTP ${response.status}`)
      }

      const data: ChapaVerifyResponse = await response.json()
      
      return data
    } catch (error) {
      console.error('Chapa verify payment error:', error)
      throw new Error(error instanceof Error ? error.message : 'Failed to verify payment')
    }
  }

  static isConfigured(config?: ChapaConfig): boolean {
    return !!(
      config &&
      config.enabled &&
      config.secretKey &&
      config.publicKey
    )
  }
}

// Create default instance
const chapaConfig: ChapaConfig = {
  publicKey: import.meta.env.VITE_CHAPA_PUBLIC_KEY || '',
  secretKey: import.meta.env.VITE_CHAPA_SECRET_KEY || '',
  callbackUrl: `${window.location.origin}/payment/callback`,
  returnUrl: `${window.location.origin}/payments`,
  enabled: !!import.meta.env.VITE_CHAPA_SECRET_KEY,
}

export const chapaService = new ChapaService(chapaConfig)
export { ChapaService }
