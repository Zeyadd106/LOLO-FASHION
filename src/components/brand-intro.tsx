'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'

/**
 * BrandIntro — a ~3s cinematic logo intro shown once per full page load.
 * The layout persists across client-side navigation, so it does not replay
 * on internal route changes. Honors prefers-reduced-motion by skipping
 * entirely, and fails open if the logo cannot load.
 */
export function BrandIntro() {
  const [done, setDone] = useState(false)
  const [logoFailed, setLogoFailed] = useState(false)
  const reduceMotion = useReducedMotion()
  const pathname = usePathname()
  const isAdmin = pathname?.startsWith('/admin') ?? false
  const show = !done && !reduceMotion && !logoFailed && !isAdmin

  useEffect(() => {
    if (!show) return
    // Fade-out begins at ~2.5s; exit transition is 0.5s → gone by ~3s.
    const timer = setTimeout(() => setDone(true), 2500)
    return () => clearTimeout(timer)
  }, [show])

  useEffect(() => {
    if (!show) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [show])

  if (reduceMotion || isAdmin) return null

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="brand-intro"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#F7F4F2]"
          role="presentation"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          {/* Soft vignette for depth */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at center, transparent 55%, rgba(84,38,61,0.06) 100%)',
            }}
          />

          <motion.div
            className="relative"
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.9, ease: [0.22, 0.61, 0.36, 1] }}
          >
            {/* Gentle glow behind the logo */}
            <motion.div
              className="pointer-events-none absolute -inset-10 rounded-full bg-[#A86F7C]/25 blur-3xl"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.55, 0] }}
              transition={{ delay: 1.2, duration: 1.4, times: [0, 0.4, 1], ease: 'easeInOut' }}
            />

            {/* Logo with clipped shine sweep */}
            <div className="relative overflow-hidden">
              <Image
                src="/images/Logo/3.png"
                alt="LOLO FASHION"
                width={1009}
                height={1005}
                priority
                onError={() => setLogoFailed(true)}
                className="h-auto w-[min(58vw,280px)] sm:w-[min(30vw,340px)]"
              />
              {/* Elegant light sweep across the mark */}
              <motion.div
                className="pointer-events-none absolute inset-y-0 w-1/3"
                style={{
                  background:
                    'linear-gradient(105deg, transparent 0%, rgba(168,111,124,0.28) 45%, rgba(255,255,255,0.5) 50%, rgba(168,111,124,0.28) 55%, transparent 100%)',
                }}
                initial={{ x: '-140%', opacity: 0 }}
                animate={{ x: '320%', opacity: [0, 1, 1, 0] }}
                transition={{
                  delay: 1.55,
                  duration: 0.95,
                  times: [0, 0.15, 0.85, 1],
                  ease: 'easeInOut',
                }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
