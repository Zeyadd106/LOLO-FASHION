"use client"

import { useRouter } from "next/navigation"
import { useTranslation } from "@/hooks/use-translation"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  const router = useRouter()
  const { locale } = useTranslation()
  const isAr = locale === "ar"

  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-24 text-center">
      <p
        dir="ltr"
        className="text-7xl font-bold tracking-tight text-brand-deep/20 sm:text-9xl"
      >
        404
      </p>
      <h1 className="mt-4 text-2xl font-bold text-ink sm:text-3xl">
        {isAr ? "الصفحة غير موجودة" : "Page not found"}
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink/60">
        {isAr
          ? "عذراً، الصفحة التي تبحثين عنها غير موجودة أو تم نقلها."
          : "Sorry, the page you're looking for doesn't exist or has been moved."}
      </p>
      <Button className="mt-8" onClick={() => router.push("/")}>
        {isAr ? "العودة إلى الرئيسية" : "Back to Home"}
      </Button>
    </main>
  )
}
