import type { EmailConfig, SMSConfig, CommunicationLog, CommunicationChannel } from '@/types'
import { uid } from '@/lib/utils'

export class CommunicationService {
  
  static async sendNotification(params: {
    recipientId: string
    recipientEmail?: string
    recipientPhone?: string
    subject: string
    message: string
    channels: CommunicationChannel[]
    emailConfig?: EmailConfig
    smsConfig?: SMSConfig
  }): Promise<CommunicationLog[]> {
    const logs: CommunicationLog[] = []
    const now = new Date().toISOString()

    for (const channel of params.channels) {
      const log: CommunicationLog = {
        id: uid('comlog'),
        recipientId: params.recipientId,
        recipientEmail: params.recipientEmail,
        recipientPhone: params.recipientPhone,
        channel,
        subject: params.subject,
        message: params.message,
        status: 'Pending',
        createdAt: now,
        updatedAt: now,
      }

      try {
        switch (channel) {
          case 'in-app':

            log.status = 'Sent'
            log.sentAt = now
            break

          case 'email':
            if (params.emailConfig?.enabled && params.recipientEmail) {
              await this.sendEmail(params.recipientEmail, params.subject, params.message, params.emailConfig)
              log.status = 'Sent'
              log.sentAt = now
            } else {
              log.status = 'Failed'
              log.errorMessage = 'Email service not configured or recipient email missing'
            }
            break

          case 'sms':
            if (params.smsConfig?.enabled && params.recipientPhone) {
              await this.sendSMS(params.recipientPhone, params.message, params.smsConfig)
              log.status = 'Sent'
              log.sentAt = now
            } else {
              log.status = 'Failed'
              log.errorMessage = 'SMS service not configured or recipient phone missing'
            }
            break

          case 'push':

            if (this.isPushSupported()) {
              await this.sendPushNotification(params.subject, params.message)
              log.status = 'Sent'
              log.sentAt = now
            } else {
              log.status = 'Failed'
              log.errorMessage = 'Push notifications not supported'
            }
            break
        }
      } catch (error) {
        log.status = 'Failed'
        log.errorMessage = error instanceof Error ? error.message : 'Unknown error'
      }

      logs.push(log)
    }

    return logs
  }

  private static async sendEmail(
    to: string,
    subject: string,
    body: string,
    config: EmailConfig
  ): Promise<void> {

    console.log('📧 Email would be sent:', { to, subject, config: config.provider })

    return new Promise((resolve, reject) => {
      setTimeout(() => {

        if (!config.fromEmail) {
          reject(new Error('From email not configured'))
        } else {
          resolve()
        }
      }, 500)
    })
  }

  private static async sendSMS(
    to: string,
    message: string,
    config: SMSConfig
  ): Promise<void> {

    console.log('📱 SMS would be sent:', { to, message, provider: config.provider })

    return new Promise((resolve, reject) => {
      setTimeout(() => {

        if (!config.senderId) {
          reject(new Error('Sender ID not configured'))
        } else {
          resolve()
        }
      }, 500)
    })
  }

  private static async sendPushNotification(
    title: string,
    body: string
  ): Promise<void> {
    if (!('Notification' in window)) {
      throw new Error('This browser does not support notifications')
    }

    if (Notification.permission === 'default') {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        throw new Error('Notification permission denied')
      }
    }

    if (Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/logo.png',
        badge: '/logo.png',
        tag: 'zion-tech-college',
      })
    } else {
      throw new Error('Notification permission not granted')
    }
  }

  static isPushSupported(): boolean {
    return 'Notification' in window
  }

  static async requestPushPermission(): Promise<NotificationPermission> {
    if (!this.isPushSupported()) {
      throw new Error('Push notifications not supported')
    }
    return await Notification.requestPermission()
  }

  static replacePlaceholders(
    template: string,
    variables: Record<string, string>
  ): string {
    let result = template
    Object.entries(variables).forEach(([key, value]) => {
      const placeholder = new RegExp(`{{${key}}}`, 'g')
      result = result.replace(placeholder, value)
    })
    return result
  }

  static isValidEmail(email: string): boolean {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return regex.test(email)
  }

  static isValidPhone(phone: string): boolean {

    const regex = /^(\+251|0)[79]\d{8}$/
    return regex.test(phone.replace(/\s/g, ''))
  }

  static formatPhoneForSMS(phone: string): string {
    let cleaned = phone.replace(/\s/g, '')
    if (cleaned.startsWith('0')) {
      cleaned = '+251' + cleaned.slice(1)
    }
    return cleaned
  }
}
