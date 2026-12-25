'use client'

import { useState } from 'react'
import { Bell, BellOff, Loader2, Smartphone, MonitorSmartphone } from 'lucide-react'
import { usePushNotification } from '@/hooks/use-push-notification'
import { useTranslation } from '@/hooks/use-translation'

function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari legacy flag
    (navigator as { standalone?: boolean }).standalone === true
  )
}

export function NotificationSettings() {
  const { isSupported, permission, subscription, requestPermission, subscribe, unsubscribe } =
    usePushNotification()
  const { locale } = useTranslation()
  const isAr = locale === 'ar'

  const [isLoading, setIsLoading] = useState(false)
  const [testState, setTestState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  const ios = isIOSDevice()
  const standalone = isStandalone()
  const isEnabled = !!subscription

  const run = async (fn: () => Promise<unknown>) => {
    setIsLoading(true)
    try {
      await fn()
    } catch (error) {
      console.error('[PushSettings] Error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleEnable = () =>
    run(async () => {
      const granted = permission === 'granted' ? true : await requestPermission()
      if (granted) await subscribe()
    })

  const handleDisable = () => run(() => unsubscribe())

  const handleTest = async () => {
    setTestState('sending')
    try {
      const res = await fetch('/api/push/test', { method: 'POST' })
      setTestState(res.ok ? 'sent' : 'error')
    } catch {
      setTestState('error')
    }
    setTimeout(() => setTestState('idle'), 4000)
  }

  const statusLabel = !isSupported
    ? isAr ? 'غير مدعوم في هذا المتصفح' : 'Not supported in this browser'
    : permission === 'denied'
      ? isAr ? 'محظورة — رفضت الإذن' : 'Blocked — permission denied'
      : isEnabled
        ? isAr ? 'مفعّلة على هذا الجهاز' : 'Enabled on this device'
        : isAr ? 'غير مفعّلة' : 'Disabled'

  return (
    <div className="space-y-5">
      {/* Status row */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-sm">
          {isEnabled ? (
            <Bell className="h-4 w-4 text-green-600" />
          ) : (
            <BellOff className="h-4 w-4 text-gray-400" />
          )}
          <span className="font-medium">{statusLabel}</span>
        </div>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          {!isEnabled ? (
            <button
              type="button"
              onClick={handleEnable}
              disabled={isLoading || !isSupported || permission === 'denied'}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />}
              {isAr ? 'تفعيل الإشعارات' : 'Enable Notifications'}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleTest}
                disabled={testState === 'sending'}
                className="flex items-center gap-2 rounded-lg border-2 border-brand px-4 py-2 text-sm font-bold text-brand transition-colors hover:bg-brand-mist disabled:opacity-50"
              >
                {testState === 'sending' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Bell className="h-4 w-4" />
                )}
                {isAr ? 'إشعار تجريبي' : 'Test Notification'}
              </button>
              <button
                type="button"
                onClick={handleDisable}
                disabled={isLoading}
                className="flex items-center gap-2 rounded-lg bg-gray-200 px-4 py-2 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-300 disabled:opacity-50"
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <BellOff className="h-4 w-4" />}
                {isAr ? 'إيقاف على هذا الجهاز' : 'Disable on this device'}
              </button>
            </>
          )}
        </div>
      </div>

      {testState === 'sent' && (
        <p className="text-sm text-green-700">
          {isAr ? 'تم إرسال الإشعار التجريبي — تحقق من إشعارات جهازك.' : 'Test notification sent — check your device notifications.'}
        </p>
      )}
      {testState === 'error' && (
        <p className="text-sm text-red-600">
          {isAr ? 'فشل إرسال الإشعار التجريبي. تأكدي من تفعيل الإشعارات أولاً.' : 'Failed to send test notification. Make sure notifications are enabled first.'}
        </p>
      )}

      {permission === 'denied' && (
        <p className="text-sm text-red-600">
          {isAr
            ? 'الإشعارات محظورة. لإعادة تفعيلها: إعدادات المتصفح ← الإشعارات ← السماح لهذا الموقع.'
            : 'Notifications are blocked. To re-enable: Browser Settings → Notifications → Allow for this site.'}
        </p>
      )}

      {!isSupported && (
        <p className="text-sm text-gray-600">
          {isAr
            ? 'هذا المتصفح لا يدعم إشعارات الويب. استخدمي Chrome على أندرويد أو Safari على iOS (داخل التطبيق المثبّت).'
            : 'This browser does not support Web Push. Use Chrome on Android or Safari on iOS (inside the installed app).'}
        </p>
      )}

      {/* iOS install instructions — required before push works on iPhone */}
      {ios && !standalone && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-amber-900">
            <Smartphone className="h-4 w-4" />
            {isAr ? 'خطوات التثبيت على iPhone (مطلوبة للإشعارات)' : 'Install on iPhone (required for notifications)'}
          </p>
          <ol className="mt-2 list-decimal space-y-1 ps-5 text-sm text-amber-900/90">
            <li>{isAr ? 'افتح لوحة التحكم في Safari.' : 'Open the Admin Dashboard in Safari.'}</li>
            <li>{isAr ? 'اضغط زر المشاركة (Share).' : 'Tap the Share button.'}</li>
            <li>{isAr ? 'اختر "إضافة إلى الشاشة الرئيسية" (Add to Home Screen).' : 'Select "Add to Home Screen".'}</li>
            <li>{isAr ? 'افتح تطبيق LOLO FASHION Admin المثبّت.' : 'Open the installed LOLO FASHION Admin app.'}</li>
            <li>{isAr ? 'ادخل إلى الإعدادات واضغط "تفعيل الإشعارات" ثم اسمح بالإذن.' : 'Go to Settings, tap "Enable Notifications", then allow permission.'}</li>
          </ol>
          <p className="mt-2 text-xs text-amber-800/80">
            {isAr
              ? 'ملاحظة: على iOS تعمل الإشعارات فقط داخل التطبيق المثبّت على الشاشة الرئيسية (iOS 16.4+)، وليس في تبويبات Safari.'
              : 'Note: on iOS, push notifications only work inside the Home Screen app (iOS 16.4+), not in Safari tabs.'}
          </p>
        </div>
      )}

      {/* Android/desktop install hint */}
      {!ios && !standalone && isSupported && (
        <p className="flex items-center gap-2 text-xs text-gray-500">
          <MonitorSmartphone className="h-4 w-4 shrink-0" />
          {isAr
            ? 'لتلقي الإشعارات والتصفح بدون اتصال، يمكنك تثبيت التطبيق من قائمة المتصفح (Install app / Add to Home screen).'
            : 'To receive notifications and browse offline, you can install the app from the browser menu (Install app / Add to Home screen).'}
        </p>
      )}
    </div>
  )
}
