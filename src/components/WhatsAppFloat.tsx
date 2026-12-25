'use client'

import { usePathname } from 'next/navigation'
import { useTranslation } from '@/hooks/use-translation'
import { WhatsAppIcon } from '@/components/icons'
import { siteConfig } from '@/lib/site'

// Floating WhatsApp chat button (hidden in admin). Number/URL live in
// src/lib/site.ts; the prefilled message in src/messages → contact.*.
export function WhatsAppFloat() {
  const pathname = usePathname()
  const { t, locale } = useTranslation()

  if (pathname?.startsWith('/admin')) return null

  const isAr = locale === 'ar'
  const message = encodeURIComponent(t('contact.whatsappMessage'))
  const label = isAr ? 'كلمنا على واتساب' : 'Chat with us on WhatsApp'

  return (
    <a
      href={`${siteConfig.whatsappUrl}?text=${message}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="group fixed bottom-5 end-5 z-40 flex h-14 w-14 items-center justify-center pb-[env(safe-area-inset-bottom)]"
    >
      {/* Tooltip */}
      <span
        role="tooltip"
        className="pointer-events-none absolute end-full me-3 hidden whitespace-nowrap rounded-full bg-brand px-3.5 py-1.5 text-xs font-bold text-white opacity-0 shadow-lg transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-[-4px] rtl:group-hover:translate-x-[4px] sm:block"
      >
        {label}
      </span>
      {/* Soft expanding rings */}
      <span aria-hidden="true" className="vg-wa-ring" />
      <span aria-hidden="true" className="vg-wa-ring vg-wa-ring-delay" />
      {/* Button */}
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform duration-300 group-hover:scale-110">
        <WhatsAppIcon className="h-7 w-7" />
      </span>
    </a>
  )
}
