'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type Variants,
} from 'framer-motion'
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { CollectionProductCard } from '@/components/collection/collection-product-card'
import { useLocale } from '@/hooks/use-locale'
import { useTranslation } from '@/hooks/use-translation'
import { useCart } from '@/hooks/use-cart'
import { useWishlist } from '@/hooks/use-wishlist'
import type { Product } from '@/types'

/* ---------------------------------------------------------------------------
 * Homepage — cinematic flagship experience:
 * parallax hero → marquee → new drop → chapters → arrivals → craft →
 * featured editorials → reviews → story → final CTA.
 * ------------------------------------------------------------------------- */

interface CategoryChapter {
  slug: string
  name: string
  nameAr: string
  fallbackImage: string
  tagline: string
  taglineAr: string
}

const CATEGORY_CHAPTERS: CategoryChapter[] = [
  {
    slug: '/collections/evening-dresses',
    name: 'EVENING DRESSES',
    nameAr: 'فساتين السهرة',
    fallbackImage: '/images/products/Evening dresses/red.jpeg',
    tagline: 'Timeless elegance',
    taglineAr: 'أناقة خالدة',
  },
]

interface CollectionProductCardData {
  id: string
  productId: string
  name: string
  slug: string
  description: string
  image: string | null
  images: Array<{
    id: string
    url: string
    cardUrl?: string | null
    thumbUrl?: string | null
    alt: string | null
    sortOrder: number
    isPrimary: boolean
  }>
  imageCount: number
  price: number
  salePrice: number | null
  available: boolean
  colorName?: string | null
  category: { id: string; name: string; slug: string }
  featured: boolean
}

function toChapterCard(product: Product): CollectionProductCardData {
  const images = product.images.map((image) => ({
    id: image.id,
    url: image.url,
    cardUrl: image.cardUrl ?? image.url,
    thumbUrl: image.thumbUrl ?? image.url,
    alt: image.alt,
    sortOrder: image.sortOrder,
    isPrimary: image.isPrimary ?? false,
  }))
  return {
    id: product.id,
    productId: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    image: images[0]?.cardUrl ?? null,
    images,
    imageCount: images.length,
    price: product.price,
    salePrice: product.salePrice,
    available: product.active,
    colorName: null,
    category: {
      id: product.category.id,
      name: product.category.name,
      slug: product.category.slug,
    },
    featured: product.featured,
  }
}

/* Scroll-triggered fade-up wrapper */
function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.7, delay, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/* Animated counter that runs once when scrolled into view */
function CountUp({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [value, setValue] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return
        observer.disconnect()
        const start = performance.now()
        const duration = 1400
        const tick = (now: number) => {
          const progress = Math.min(1, (now - start) / duration)
          const eased = 1 - Math.pow(1 - progress, 3)
          setValue(Math.round(eased * to))
          if (progress < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      },
      { threshold: 0.4 }
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [to])

  return (
    <span ref={ref}>
      {value.toLocaleString()}
      {suffix}
    </span>
  )
}

const headlineContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } },
}

const headlineWord: Variants = {
  hidden: { opacity: 0, y: 30, rotateX: -45 },
  show: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    transition: { duration: 0.7, ease: [0.22, 0.61, 0.36, 1] },
  },
}

const gridContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
}

const gridItem: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 0.61, 0.36, 1] },
  },
}

const MARQUEE_WORDS = [
  'EVENING DRESSES',
  'CUSTOM ORDERS',
  'PREMIUM FABRICS',
  'CASH ON DELIVERY',
  'TIMELESS ELEGANCE',
  'WORN LOLO',
]

const MARQUEE_WORDS_AR = [
  'فساتين السهرة',
  'طلبات مخصصة',
  'أقمشة فاخرة',
  'الدفع عند الاستلام',
  'أناقة خالدة',
  'LOLO FASHION',
]

export default function HomePage() {
  const { locale, setLocale } = useLocale()
  const { t } = useTranslation()
  const { cartCount } = useCart()
  const { wishlistCount } = useWishlist()
  const reduceMotion = useReducedMotion()

  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  const { scrollY, scrollYProgress } = useScroll()
  const heroY = useTransform(scrollY, [0, 700], [0, reduceMotion ? 0 : 130])
  const heroFade = useTransform(scrollY, [0, 550], [1, reduceMotion ? 1 : 0.25])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const response = await fetch('/api/products')
        const data = await response.json()
        if (!cancelled) setProducts(Array.isArray(data) ? data : [])
      } catch (error) {
        console.error('Error loading home data:', error)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const activeProducts = useMemo(
    () => products.filter((product) => product.active),
    [products]
  )

  const chapterCards = useMemo(() => {
    const map = new Map<string, CollectionProductCardData[]>()
    for (const chapter of CATEGORY_CHAPTERS) {
      map.set(chapter.slug, [])
    }
    for (const product of activeProducts) {
      const chapter = CATEGORY_CHAPTERS.find(
        (candidate) =>
          `/collections/${product.category.slug}` === candidate.slug
      )
      if (!chapter) continue
      map.get(chapter.slug)!.push(toChapterCard(product))
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.name.localeCompare(b.name))
    }
    return map
  }, [activeProducts])

  const headlineWords = t('hero.title').split(' ')
  const isAr = locale === 'ar'
  const marqueeWords = isAr ? MARQUEE_WORDS_AR : MARQUEE_WORDS
  const chapterName = (chapter: CategoryChapter) => (isAr ? chapter.nameAr : chapter.name)
  const chapterTagline = (chapter: CategoryChapter) => (isAr ? chapter.taglineAr : chapter.tagline)

  const reviews =
    isAr
      ? [
          { name: 'مريم', text: 'الخامة ناعمة والشكل أحلى من الصور. المقاس مظبوط بالظبط.', stars: 5 },
          { name: 'كريم', text: 'لبست فستان السهرة لفرح — القصّة فخمة والألوان أجمل من الصور.', stars: 5 },
          { name: 'عمر', text: 'تجربة شراء سهلة والدفع عند الاستلام. هوصل لكل صحابي.', stars: 5 },
        ]
      : [
          { name: 'Mariam S.', text: 'The fabric feels luxurious and the silhouette is even more beautiful in person.', stars: 5 },
          { name: 'Salma M.', text: 'Ordered the burgundy dress for a wedding — got so many compliments. True to size.', stars: 5 },
          { name: 'Yasmin K.', text: 'Easy ordering, cash on delivery, and the dress exceeded my expectations.', stars: 5 },
        ]

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header
        locale={locale}
        setLocale={setLocale}
        cartCount={cartCount}
        wishlistCount={wishlistCount}
        t={t}
      />

      {/* Scroll progress */}
      <motion.div
        aria-hidden
        style={{ scaleX: scrollYProgress }}
        className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-brand via-dusty to-brand"
      />

      <main className="flex-1">
        {/* ------------------------------------------------ HERO */}
        <section className="relative isolate overflow-hidden bg-brand-deep text-white">
          {/* Ambient glow */}
          <div
            aria-hidden
            className="pointer-events-none absolute -end-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-rosewood/25 blur-[120px]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-48 start-0 h-[30rem] w-[30rem] rounded-full bg-brand/60 blur-[120px]"
          />
          {/* Ghost campaign numeral */}
          <div
            aria-hidden
            className="us-text-stroke pointer-events-none absolute -top-10 end-0 select-none text-[24vw] font-bold leading-none opacity-30 lg:text-[12rem]"
          >
            N°01
          </div>

          <div className="relative mx-auto grid max-w-7xl gap-10 px-5 pb-14 pt-8 sm:px-8 lg:min-h-[92vh] lg:grid-cols-12 lg:items-stretch lg:gap-12 lg:pb-0 lg:pt-0">
            {/* Editorial copy — vertically centered rail */}
            <motion.div
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.22, 0.61, 0.36, 1] }}
              style={{ opacity: heroFade }}
              className="relative z-10 flex flex-col justify-center border-b border-white/10 pb-10 lg:col-span-5 lg:border-b-0 lg:border-e lg:border-white/10 lg:pb-0 lg:pe-10"
            >
              <p className="mb-7 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.3em] text-dusty">
                <span className="h-px w-10 bg-dusty" aria-hidden />
                {isAr ? 'التشكيلة الجديدة — ستايل السهرة' : 'New Season — The Evening Edit'}
              </p>

              <motion.h1
                variants={headlineContainer}
                initial="hidden"
                animate="show"
                className="text-[13vw] font-medium leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-[4.2rem] xl:text-[4.6rem]"
                style={{ perspective: 800 }}
              >
                {headlineWords.map((word, i) => (
                  <motion.span
                    key={`${word}-${i}`}
                    variants={headlineWord}
                    className={`mr-[0.22em] inline-block ${
                      i === headlineWords.length - 1 ? 'text-dusty' : ''
                    }`}
                  >
                    {word}
                  </motion.span>
                ))}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.55, ease: 'easeOut' }}
                className="mt-7 max-w-md text-[15px] leading-relaxed text-white/65 sm:text-base"
              >
                {t('hero.subtitle')}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.7, ease: 'easeOut' }}
                className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center"
              >
                <Link
                  href="/collections/evening-dresses"
                  className="us-cta us-shine group inline-flex items-center justify-center gap-2 rounded-full bg-white px-9 py-4 text-sm font-bold text-brand-deep"
                >
                  {isAr ? 'اكتشفي التشكيلة' : 'Explore the Collection'}
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                    aria-hidden
                  />
                </Link>
                <Link
                  href="/about"
                  className="us-cta inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-9 py-4 text-sm font-bold text-white transition-colors duration-300 hover:bg-white/10"
                >
                  {isAr ? 'اكتشفي المزيد' : 'Discover More'}
                </Link>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.95 }}
                className="mt-12 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/10 pt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45"
              >
                <span>{isAr ? 'عربون ٥٠٠ ج.م' : '500 EGP deposit'}</span>
                <span className="h-3 w-px bg-white/20" aria-hidden />
                <span>{isAr ? 'فودافون كاش / إنستاباي' : 'Vodafone Cash / InstaPay'}</span>
                <span className="h-3 w-px bg-white/20" aria-hidden />
                <span>{isAr ? 'توصيل عادي أو سريع' : 'Standard / express delivery'}</span>
              </motion.div>
            </motion.div>

            {/* Campaign image — dominant visual */}
            <motion.div
              initial={{ opacity: 0, y: 44 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 0.61, 0.36, 1] }}
              className="relative lg:col-span-7"
            >
              <motion.div style={{ y: heroY }} className="relative h-full">
                <div className="relative aspect-[4/5] overflow-hidden bg-brand-mist sm:aspect-[5/4] lg:aspect-auto lg:h-full lg:min-h-[80vh]">
                  <Image
                    src="/images/products/Evening dresses/burgundy.jpeg"
                    alt="LOLO FASHION — elegant evening dresses"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    className="object-cover object-[center_22%] transition-transform duration-[1.6s] ease-out hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

                  {/* Top editorial tag */}
                  <span className="absolute start-5 top-5 bg-white/90 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.25em] text-brand backdrop-blur-sm">
                    {isAr ? 'إطلالة الحملة — ٠١' : 'Campaign look — N°01'}
                  </span>

                  {/* Bottom caption bar */}
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-7">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/80">
                      {isAr ? 'فساتين السهرة' : 'Evening Dresses'}
                    </p>
                    <Link
                      href="/collections/evening-dresses"
                      className="group inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-deep transition-colors hover:bg-dusty"
                    >
                      {isAr ? 'تسوّقي الآن' : 'Shop the edit'}
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                        aria-hidden
                      />
                    </Link>
                  </div>
                </div>
                {/* Offset hairline frame */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute -bottom-3 -end-3 -z-10 h-full w-full border border-dusty/40"
                />
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* ------------------------------------------------ MARQUEE */}
        <div className="overflow-hidden border-y border-brand-deep bg-brand py-4" aria-hidden>
          <div className={`us-marquee-track items-center gap-8 text-sm font-bold ${isAr ? '' : 'tracking-[0.25em]'} text-white`}>
            {[...marqueeWords, ...marqueeWords].map((word, i) => (
              <span key={i} className="flex items-center gap-8">
                <span className={i % 2 === 1 ? 'text-dusty' : ''}>{word}</span>
                <Sparkles className="h-4 w-4 text-white/40" aria-hidden />
              </span>
            ))}
          </div>
        </div>

        {/* ------------------------------------------------ CHAPTERS */}
        <section className="relative overflow-hidden py-20 sm:py-28">
          <div
            aria-hidden
            className="us-text-stroke-dark pointer-events-none absolute -top-4 start-0 select-none text-[20vw] font-bold leading-none tracking-tighter opacity-60 lg:text-[12rem]"
          >
            01
          </div>
          <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
            <Reveal className="mb-12 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-ink/50">
                  <span className="h-px w-8 bg-brand" aria-hidden />
                  {t('home.featuredCollections')}
                </p>
                <h2 className="text-3xl font-medium tracking-tight text-ink sm:text-5xl">
                  {t('home.shopByCategory')}
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/60 sm:text-base">
                  {t('home.shopByCategorySubtitle')}
                </p>
              </div>
              <Link
                href="/categories"
                className="group inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline hover:underline-offset-4"
              >
                {t('common.viewAll')}
                <ChevronRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                  aria-hidden
                />
              </Link>
            </Reveal>

            <motion.div
              variants={gridContainer}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7"
            >
              {CATEGORY_CHAPTERS.map((chapter, index) => (
                <motion.div key={chapter.slug} variants={gridItem}>
                  <Link
                    href={chapter.slug}
                    aria-label={chapterName(chapter)}
                    className="us-tilt us-shine group block rounded-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                  >
                    <div className="relative aspect-[4/5] overflow-hidden rounded-none bg-brand-mist shadow-[0_24px_60px_-30px_rgba(0,0,0,0.45)] transition-shadow duration-500 group-hover:shadow-[0_36px_80px_-28px_rgba(0,0,0,0.55)]">
                      <Image
                        fill
                        src={chapter.fallbackImage}
                        alt={chapterName(chapter)}
                        sizes="(max-width: 1024px) 100vw, 33vw"
                        priority={false}
                        loading="lazy"
                        className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-110 group-hover:rotate-[0.5deg]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                      <span className="absolute end-5 top-5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-[0.2em] text-white backdrop-blur-md">
                        0{index + 1}
                      </span>
                      <div className="absolute inset-x-0 bottom-0 translate-y-0 p-6 transition-transform duration-500 sm:p-8">
                        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-dusty">
                          {chapterTagline(chapter)}
                        </p>
                        <p className="mt-1 text-2xl font-medium tracking-tight text-white sm:text-3xl">
                          {chapterName(chapter)}
                        </p>
                        <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-black opacity-0 transition-all duration-500 group-hover:opacity-100">
                          {t('common.viewCollection')}
                          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden />
                        </span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        <div className="us-rule mx-auto max-w-7xl" aria-hidden />

        {/* ------------------------------------------------ CRAFT */}
        <section className="border-y border-brand-line bg-white py-14">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:grid-cols-3 sm:px-8">
            {[
              {
                icon: Truck,
                title: isAr ? 'توصيل سريع' : 'Fast delivery',
                text: isAr ? 'من ٢ لـ ٥ أيام عمل لأي مكان في مصر.' : '2–5 business days anywhere in Egypt.',
              },
              {
                icon: ShieldCheck,
                title: isAr ? 'دفع آمن' : 'Cash on delivery',
                text: isAr ? 'ادفع كاش لما تستلم طلبك.' : 'Pay in cash when your order arrives.',
              },
              {
                icon: RefreshCcw,
                title: isAr ? 'استبدال سهل' : '14-day exchange',
                text: isAr ? 'استبدال المقاس خلال ١٤ يوم.' : 'Hassle-free size exchange within 14 days.',
              },
            ].map((feature, i) => (
              <Reveal key={feature.title} delay={i * 0.1} className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-none bg-brand text-white">
                  <feature.icon className="h-5 w-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-bold text-ink">{feature.title}</span>
                  <span className="mt-1 block text-sm text-ink/60">{feature.text}</span>
                </span>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------ FEATURED CHAPTERS */}
        {CATEGORY_CHAPTERS.map((chapter, index) => {
          const chapterProducts = chapterCards.get(chapter.slug) ?? []
          if (chapterProducts.length === 0) return null
          const flip = index % 2 === 1
          return (
            <section
              key={chapter.slug}
              className={flip ? 'bg-brand text-white' : 'bg-white'}
            >
              <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[0.9fr_1.4fr] lg:gap-14 lg:py-28">
                <Reveal className={flip ? 'lg:order-2' : ''}>
                  <p
                    className={`mb-3 text-xs font-bold uppercase tracking-[0.25em] ${
                      flip ? 'text-white/50' : 'text-ink/50'
                    }`}
                  >
                    {t('home.featuredCollections').toUpperCase()} — 0{index + 1}
                  </p>
                  <h2 className="text-4xl font-medium tracking-tight sm:text-5xl">
                    {chapterName(chapter)}
                    <span className={`block text-lg font-semibold ${flip ? 'text-dusty' : 'text-ink/50'}`}>
                      {chapterTagline(chapter)} · {chapterProducts.length}{' '}
                      {chapterProducts.length === 1
                        ? t('collection.piece')
                        : t('collection.pieces')}
                    </span>
                  </h2>
                  <Link
                    href={chapter.slug}
                    className={`us-cta group mt-8 inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-bold ${
                      flip ? 'bg-white text-black' : 'bg-brand text-white'
                    }`}
                  >
                    {t('common.viewAll')}
                    <ChevronRight
                      className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                      aria-hidden
                    />
                  </Link>
                </Reveal>
                <motion.div
                  variants={gridContainer}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, amount: 0.1 }}
                  className={`grid grid-cols-2 gap-4 sm:grid-cols-3 lg:gap-5 ${flip ? 'lg:order-1' : ''}`}
                >
                  {chapterProducts.slice(0, 3).map((product) => (
                    <motion.div key={product.id} variants={gridItem}>
                      <CollectionProductCard product={product} locale={locale} />
                    </motion.div>
                  ))}
                </motion.div>
              </div>
            </section>
          )
        })}

        {/* ------------------------------------------------ REVIEWS */}
        <section className="relative overflow-hidden bg-brand-mist/50 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <Reveal className="mb-12 text-center">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-brand px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-white">
                <Star className="h-3.5 w-3.5 fill-dusty text-dusty" aria-hidden />
                4.9 — {isAr ? 'تقييم عملائنا' : 'Loved by our community'}
              </p>
              <h2 className="text-3xl font-medium tracking-tight text-ink sm:text-5xl">
                {isAr ? 'قالوا عنا' : 'Worn. Rated. Repeated.'}
              </h2>
            </Reveal>
            <motion.div
              variants={gridContainer}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
              className="grid gap-5 md:grid-cols-3"
            >
              {reviews.map((review) => (
                <motion.figure
                  key={review.name}
                  variants={gridItem}
                  whileHover={{ y: -6 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                  className="rounded-none border border-brand-line bg-white p-7 shadow-[0_24px_60px_-34px_rgba(0,0,0,0.35)]"
                >
                  <div className="flex gap-1" aria-label={`${review.stars} stars`}>
                    {Array.from({ length: review.stars }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-dusty text-dusty" aria-hidden />
                    ))}
                  </div>
                  <blockquote className="mt-4 text-sm leading-relaxed text-ink/80">
                    “{review.text}”
                  </blockquote>
                  <figcaption className="mt-5 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                      {review.name.charAt(0)}
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-ink">{review.name}</span>
                      <span className="flex items-center gap-1 text-xs text-ink/50">
                        <BadgeCheck className="h-3.5 w-3.5 text-green-600" aria-hidden />
                        {isAr ? 'مشتري موثّق' : 'Verified buyer'}
                      </span>
                    </span>
                  </figcaption>
                </motion.figure>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ------------------------------------------------ STORY */}
        <section className="overflow-hidden bg-white">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-28">
            <Reveal>
              <p className="mb-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-ink/50">
                <span className="h-px w-8 bg-brand" aria-hidden />
                {t('home.ourStory')}
              </p>
              <h2 className="text-3xl font-medium leading-tight tracking-tight text-ink sm:text-5xl">
                {t('home.ourStory')}
              </h2>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-ink/75 sm:text-lg">
                {t('home.ourStoryText')}
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/about"
                  className="us-cta us-shine group inline-flex items-center justify-center gap-2 rounded-full bg-brand px-8 py-3.5 text-sm font-bold text-white"
                >
                  {t('nav.about')}
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                    aria-hidden
                  />
                </Link>
                <Link
                  href="/shop"
                  className="us-cta inline-flex items-center justify-center gap-2 rounded-full border-2 border-brand px-8 py-3 text-sm font-bold text-brand transition-colors duration-300 hover:bg-brand hover:text-white"
                >
                  {t('common.shopNow')}
                </Link>
              </div>
            </Reveal>

            <motion.div
              initial={{ opacity: 0, y: 32, rotate: 1.5 }}
              whileInView={{ opacity: 1, y: 0, rotate: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              whileHover={{ rotate: -0.5, scale: 1.01 }}
              className="us-shine relative aspect-[4/5] overflow-hidden rounded-none bg-brand-mist shadow-[0_40px_90px_-40px_rgba(0,0,0,0.5)]"
            >
              <Image
                fill
                src="/images/products/Evening dresses/lavander.jpeg"
                alt="LOLO FASHION — premium evening collection"
                sizes="(max-width: 1024px) 100vw, 42vw"
                priority={false}
                loading="lazy"
                className="object-cover transition-transform duration-[1.4s] ease-out hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <p className="us-glass inline-block rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-white">
                  {isAr ? 'تسوقي الآن' : 'Shop the collection'}
                </p>
                <p className="mt-3 text-lg font-bold leading-snug text-white sm:text-xl">
                  {t('home.joinMovement')}
                </p>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ------------------------------------------------ FINAL CTA */}
        <section className="bg-white px-5 pb-20 sm:px-8 sm:pb-28">
          <Reveal className="relative mx-auto max-w-7xl overflow-hidden rounded-none bg-brand px-6 py-16 text-center text-white sm:px-12 sm:py-20">
            <div className="us-glow absolute -left-20 -top-20 h-72 w-72 rounded-full" aria-hidden />
            <div className="us-glow absolute -bottom-24 -right-16 h-80 w-80 rounded-full" aria-hidden />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="relative"
            >
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-dusty">
                {isAr ? 'جاهز؟' : 'Ready when you are'}
              </p>
              <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-medium leading-tight tracking-tight sm:text-5xl">
                {isAr ? 'أناقتك تبدأ من هنا' : 'Your elegance is one click away.'}
              </h2>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/shop"
                  className="us-cta us-shine group inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-10 py-4 text-sm font-bold text-black sm:w-auto"
                >
                  {t('common.shopNow')}
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                    aria-hidden
                  />
                </Link>
                <Link
                  href="/track"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/30 px-10 py-4 text-sm font-bold text-white transition-colors duration-300 hover:bg-white/10 sm:w-auto"
                >
                  {isAr ? 'تتبع طلبك' : 'Track your order'}
                </Link>
              </div>
            </motion.div>
          </Reveal>
        </section>
      </main>

      <Footer locale={locale} t={t} />
    </div>
  )
}
