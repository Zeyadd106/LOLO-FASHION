/**
 * Web Push Notification Utilities
 *
 * Handles VAPID key generation and push notification sending.
 */

import webpush from 'web-push'
import { prisma } from '@/lib/prisma'

// Only configure VAPID if keys are present
const publicVapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
const privateVapidKey = process.env.VAPID_PRIVATE_KEY

if (publicVapidKey && privateVapidKey) {
  try {
    webpush.setVapidDetails(
      'mailto:lolofashion@gmail.com',
      publicVapidKey,
      privateVapidKey
    )
  } catch (error) {
    console.warn('[WebPush] Failed to configure VAPID details:', error)
  }
} else {
  console.warn('[WebPush] VAPID keys not configured. Push notifications will not work.')
}

export interface PushSubscription {
  endpoint: string
  keys: {
    p256dh: string
    auth: string
  }
}

/**
 * Send push notification to a subscription
 */
export async function sendPushNotification(
  subscription: PushSubscription,
  payload: string | object
): Promise<void> {
  if (!publicVapidKey || !privateVapidKey) {
    throw new Error('[WebPush] VAPID keys not configured')
  }

  try {
    const payloadString = typeof payload === 'string' ? payload : JSON.stringify(payload)

    await webpush.sendNotification(subscription, payloadString, {
      TTL: 3600, // Time to live: 1 hour
      urgency: 'high',
    })

    console.log('[WebPush] Notification sent successfully')
  } catch (error) {
    console.error('[WebPush] Failed to send notification:', error)
    throw error
  }
}

/**
 * Send push notification to multiple subscriptions
 */
export async function sendPushNotificationToAll(
  subscriptions: PushSubscription[],
  payload: string | object
): Promise<{ success: number; failed: number }> {
  let success = 0
  let failed = 0

  for (const subscription of subscriptions) {
    try {
      await sendPushNotification(subscription, payload)
      success++
    } catch (error) {
      console.error('[WebPush] Failed to send to subscription:', error)
      failed++

      // 404/410 = subscription expired or revoked — deactivate it so we stop
      // retrying a dead endpoint. Fire-and-forget; never blocks delivery.
      const statusCode = (error as { statusCode?: number }).statusCode
      if (statusCode === 404 || statusCode === 410) {
        prisma.pushSubscription
          .updateMany({
            where: { endpoint: subscription.endpoint },
            data: { active: false },
          })
          .catch((dbError) =>
            console.error('[WebPush] Failed to deactivate expired subscription:', dbError)
          )
      }
    }
  }

  return { success, failed }
}

/**
 * Validate subscription object
 */
export function isValidSubscription(subscription: unknown): subscription is PushSubscription {
  const sub = subscription as PushSubscription | null
  return (
    !!sub &&
    typeof sub.endpoint === 'string' &&
    !!sub.keys &&
    typeof sub.keys.p256dh === 'string' &&
    typeof sub.keys.auth === 'string'
  )
}
