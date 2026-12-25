'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Bell, CheckCheck } from 'lucide-react'
import { useNotifications } from '@/hooks/use-notifications'
import { useTranslation } from '@/hooks/use-translation'

function timeAgo(iso: string, isAr: boolean): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return isAr ? 'الآن' : 'now'
  if (mins < 60) return isAr ? `قبل ${mins} د` : `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return isAr ? `قبل ${hours} س` : `${hours}h ago`
  return new Date(iso).toLocaleDateString(isAr ? 'ar-EG' : 'en-EG')
}

export function NotificationBell() {
  const { locale } = useTranslation()
  const isAr = locale === 'ar'
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications()
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const prevUnread = useRef(0)
  const initialized = useRef(false)

  // Transient toast when the unread count grows (new order notification).
  // The first poll only seeds the baseline — no toast for pre-existing items.
  useEffect(() => {
    const hasData = unreadCount > 0 || notifications.length > 0
    if (!initialized.current) {
      if (!hasData) return
      initialized.current = true
      prevUnread.current = unreadCount
      return
    }
    if (unreadCount > prevUnread.current) {
      const latest = notifications.find((n) => !n.read)
      setToast(latest ? `${latest.title} — ${latest.body}` : null)
      const id = setTimeout(() => setToast(null), 6000)
      prevUnread.current = unreadCount
      return () => clearTimeout(id)
    }
    prevUnread.current = unreadCount
  }, [unreadCount, notifications])

  // Close dropdown on outside click / Escape
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={isAr ? 'الإشعارات' : 'Notifications'}
        aria-expanded={open}
        className="relative rounded-full p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D9A6A0] px-1 text-[10px] font-bold text-[#3B1C2B]">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute end-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-white/10 bg-[#2A1420] text-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <p className="text-sm font-bold">{isAr ? 'الإشعارات' : 'Notifications'}</p>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="flex items-center gap-1 text-xs text-white/60 transition-colors hover:text-white"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {isAr ? 'تحديد الكل كمقروء' : 'Mark all read'}
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-white/50">
                {isAr ? 'لا توجد إشعارات بعد' : 'No notifications yet'}
              </p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`border-b border-white/5 px-4 py-3 transition-colors hover:bg-white/5 ${
                    n.read ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {!n.read && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#D9A6A0]" aria-hidden />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-snug">{n.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-white/70">{n.body}</p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="text-[10px] text-white/40" dir="ltr">
                          {timeAgo(n.createdAt, isAr)}
                        </span>
                        <div className="flex items-center gap-2">
                          {!n.read && (
                            <button
                              type="button"
                              onClick={() => markRead(n.id)}
                              className="text-[10px] text-white/50 underline-offset-2 hover:text-white hover:underline"
                            >
                              {isAr ? 'تحديد كمقروء' : 'Mark read'}
                            </button>
                          )}
                          <Link
                            href={n.orderId ? `/admin/orders/${n.orderId}` : '/admin/orders'}
                            onClick={() => {
                              setOpen(false)
                              if (!n.read) markRead(n.id)
                            }}
                            className="text-[10px] font-bold text-[#D9A6A0] underline-offset-2 hover:underline"
                          >
                            {isAr ? 'عرض الطلب' : 'View order'}
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {toast && (
        <button
          type="button"
          onClick={() => {
            setToast(null)
            setOpen(true)
          }}
          className="fixed bottom-6 end-6 z-[60] w-80 max-w-[calc(100vw-3rem)] rounded-xl border border-[#D9A6A0]/40 bg-[#2A1420] px-4 py-3 text-start text-white shadow-2xl transition-opacity"
        >
          <p className="text-sm font-bold text-[#D9A6A0]">{isAr ? 'إشعار جديد' : 'New notification'}</p>
          <p className="mt-0.5 line-clamp-2 text-xs text-white/80">{toast}</p>
        </button>
      )}
    </div>
  )
}
