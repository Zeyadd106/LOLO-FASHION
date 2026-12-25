'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export interface AdminNotification {
  id: string
  type: string
  orderId: string | null
  orderNumber: string | null
  title: string
  body: string
  read: boolean
  createdAt: string
}

const POLL_INTERVAL_MS = 15000

// Polls GET /api/admin/notifications for the in-dashboard notification center.
// Polling matches the existing useLiveOrders pattern; swap for SSE later if needed.
export function useNotifications(intervalMs = POLL_INTERVAL_MS) {
  const [notifications, setNotifications] = useState<AdminNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [unauthorized, setUnauthorized] = useState(false)
  const mounted = useRef(true)

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/notifications?limit=20')
      if (res.status === 401) {
        setUnauthorized(true)
        return
      }
      if (!res.ok) return
      const data = await res.json()
      if (!mounted.current) return
      setNotifications(Array.isArray(data.notifications) ? data.notifications : [])
      setUnreadCount(typeof data.unreadCount === 'number' ? data.unreadCount : 0)
    } catch (error) {
      console.error('[Notifications] Poll error:', error)
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    const first = setTimeout(refresh, 0)
    const id = setInterval(refresh, intervalMs)
    return () => {
      mounted.current = false
      clearTimeout(first)
      clearInterval(id)
    }
  }, [refresh, intervalMs])

  const markRead = useCallback(async (id: string) => {
    // Optimistic update
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
    setUnreadCount((c) => Math.max(0, c - 1))
    try {
      await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
    } catch (error) {
      console.error('[Notifications] Mark read failed:', error)
    }
  }, [])

  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    setUnreadCount(0)
    try {
      await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true }),
      })
    } catch (error) {
      console.error('[Notifications] Mark all read failed:', error)
    }
  }, [])

  return { notifications, unreadCount, unauthorized, refresh, markRead, markAllRead }
}
