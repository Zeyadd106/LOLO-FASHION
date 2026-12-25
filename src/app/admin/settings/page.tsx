'use client'

import { AdminSidebar } from '@/components/admin/admin-sidebar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useLocale } from '@/hooks/use-locale'
import { useTranslation } from '@/hooks/use-translation'
import { useState, useEffect } from 'react'
import { NotificationSettings } from '@/components/admin/notification-settings'

export default function AdminSettingsPage() {
  const { locale, setLocale } = useLocale()
  const { t } = useTranslation()
  const [currentAdmin, setCurrentAdmin] = useState({ name: '', email: '' })

  useEffect(() => {
    const timer = setTimeout(() => {
      const adminName = localStorage.getItem('adminName') || 'Admin'
      const adminEmail = localStorage.getItem('adminEmail') || 'admin@lolofashion.com'
      setCurrentAdmin({ name: adminName, email: adminEmail })
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="flex min-h-screen bg-ivory">
      <AdminSidebar currentAdmin={currentAdmin} locale={locale} setLocale={setLocale} t={t} />

      <main className="flex-1 lg:ms-64 p-4 md:p-8">
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold">{t('admin.settings')}</h1>
          <p className="text-gray-600">{t('admin.manageSettings')}</p>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.storeInfo')}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">{t('admin.storeInfoDesc')}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.paymentSettings')}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">{t('admin.paymentSettingsDesc')}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.shippingSettings')}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">{t('admin.shippingSettingsDesc')}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{locale === 'ar' ? 'الإشعارات' : 'Notifications'}</CardTitle>
            </CardHeader>
            <CardContent>
              <NotificationSettings />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
