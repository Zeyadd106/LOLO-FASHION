import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { sendPushNotificationToAll, isValidSubscription } from '@/lib/web-push'

export async function POST() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const subscriptions = await prisma.pushSubscription.findMany({
      where: { adminId: session.id, active: true },
    })

    const targets = subscriptions
      .map((sub) => ({
        endpoint: sub.endpoint,
        keys: { p256dh: sub.p256dh, auth: sub.auth },
      }))
      .filter(isValidSubscription)

    if (targets.length === 0) {
      return NextResponse.json(
        { error: 'no-subscriptions', message: 'No active push subscriptions for this device' },
        { status: 400 }
      )
    }

    const result = await sendPushNotificationToAll(targets, {
      title: 'إشعار تجريبي',
      body: 'هذا إشعار تجريبي من لوحة تحكم LOLO FASHION — الإشعارات تعمل بشكل صحيح.',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: 'test-notification',
      url: '/admin/dashboard',
      data: { type: 'TEST' },
    })

    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    console.error('[Push] Test notification error:', error)
    return NextResponse.json({ error: 'Failed to send test notification' }, { status: 500 })
  }
}
