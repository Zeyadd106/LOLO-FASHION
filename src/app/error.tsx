"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useTranslation } from "@/hooks/use-translation"
import { Button } from "@/components/ui/button"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const router = useRouter()
  const { locale } = useTranslation()
  const isAr = locale === "ar"

  useEffect(() => {
    console.error("[AppError]", error)
  }, [error])

  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-24 text-center">
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">
        {isAr ? "حدث خطأ ما" : "Something went wrong"}
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink/60">
        {isAr
          ? "نعتذر عن الإزعاج. حاولي مرة أخرى، وإذا استمرت المشكلة تواصلي معنا."
          : "We're sorry for the inconvenience. Please try again, and if the problem persists, contact us."}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={reset}>
          {isAr ? "حاولي مرة أخرى" : "Try again"}
        </Button>
        <Button variant="outline" onClick={() => router.push("/")}>
          {isAr ? "العودة إلى الرئيسية" : "Back to Home"}
        </Button>
      </div>
    </main>
  )
}
