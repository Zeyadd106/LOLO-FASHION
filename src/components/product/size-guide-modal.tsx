'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Ruler, X, Check, ArrowRight } from 'lucide-react'
import {
  recommendSize,
  WEIGHT_RANGE_KG,
  HEIGHT_RANGE_CM,
  type SizeRecommendation,
} from '@/lib/size-chart'

interface SizeGuideModalProps {
  open: boolean
  onClose: () => void
  /** Called with the size the customer confirmed — parent selects it. */
  onSelect: (size: string) => void
  /** Sizes this product actually offers (e.g. ['XS','S','M','L','XL']). */
  availableSizes: string[]
  isAr: boolean
}

function normalize(size: string) {
  const s = size.trim().toUpperCase()
  return s === 'XXL' ? '2XL' : s
}

export function SizeGuideModal({ open, onClose, onSelect, availableSizes, isAr }: SizeGuideModalProps) {
  const [weight, setWeight] = useState('')
  const [height, setHeight] = useState('')
  const [result, setResult] = useState<SizeRecommendation | null>(null)
  const [fieldError, setFieldError] = useState('')
  const weightRef = useRef<HTMLInputElement>(null)

  // Keep entered values while the guide is open; reset result on open.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setResult(null)
      setFieldError('')
    }
  }

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => weightRef.current?.focus(), 250)
    return () => clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const findSize = () => {
    const w = Number(weight)
    const h = Number(height)
    if (!weight.trim() || !height.trim() || Number.isNaN(w) || Number.isNaN(h)) {
      setFieldError(isAr ? 'من فضلك أدخل الوزن والطول.' : 'Please enter both weight and height.')
      setResult(null)
      return
    }
    const rec = recommendSize(w, h)
    if (rec.status === 'invalid') {
      setFieldError(
        isAr
          ? `الوزن يجب أن يكون بين ${WEIGHT_RANGE_KG.min}–${WEIGHT_RANGE_KG.max} كجم والطول بين ${HEIGHT_RANGE_CM.min}–${HEIGHT_RANGE_CM.max} سم.`
          : `Weight must be ${WEIGHT_RANGE_KG.min}–${WEIGHT_RANGE_KG.max} kg and height ${HEIGHT_RANGE_CM.min}–${HEIGHT_RANGE_CM.max} cm.`
      )
      setResult(null)
      return
    }
    setFieldError('')
    setResult(rec)
  }

  // Map the chart recommendation onto a size this product actually sells.
  const mapToAvailable = (chartSize: string): { size: string; exact: boolean } | null => {
    const norm = normalize(chartSize)
    const exact = availableSizes.find((s) => normalize(s) === norm)
    if (exact) return { size: exact, exact: true }
    // Chart ordering for "closest size" fallback.
    const order = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL', '7XL', '8XL', '9XL', '10XL']
    const target = order.indexOf(norm)
    if (target === -1) return null
    let best: { size: string; dist: number } | null = null
    for (const s of availableSizes) {
      const idx = order.indexOf(normalize(s))
      if (idx === -1) continue
      const dist = Math.abs(idx - target)
      if (!best || dist < best.dist || (dist === best.dist && idx > order.indexOf(normalize(best.size)))) {
        best = { size: s, dist }
      }
    }
    return best ? { size: best.size, exact: false } : null
  }

  const recommended =
    result?.status === 'ok' ? mapToAvailable(result.size) : null

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[80] flex items-end justify-center bg-brand-deep/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'دليل المقاسات' : 'Size guide'}
        >
          <motion.div
            initial={{ opacity: 0, y: 48, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 48, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.22, 0.61, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-none border border-brand-line bg-white shadow-2xl sm:rounded-none"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-brand-line bg-brand-mist/50 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white">
                  <Ruler className="h-4.5 w-4.5" aria-hidden />
                </span>
                <div>
                  <h2 className="text-base font-bold text-ink">
                    {isAr ? 'دليل المقاسات' : 'Size Guide'}
                  </h2>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/50">
                    {isAr ? 'اعرف مقاسك' : 'Find My Size'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="rounded-full p-2 text-ink/50 transition-colors hover:bg-brand-mist hover:text-ink"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              <h3 className="text-lg font-bold text-ink">
                {isAr ? 'اعرف مقاسك المثالي' : 'Find Your Perfect Size'}
              </h3>
              <p className="mt-1 text-sm text-ink/55">
                {isAr
                  ? 'أدخل وزنك وطولك وسنرشح لك أنسب مقاس.'
                  : 'Enter your weight and height and we\'ll recommend the best size.'}
              </p>

              {/* Inputs */}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sg-weight" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-ink/60">
                    {isAr ? 'الوزن (كجم)' : 'Weight (KG)'}
                  </label>
                  <input
                    id="sg-weight"
                    ref={weightRef}
                    type="number"
                    inputMode="numeric"
                    min={WEIGHT_RANGE_KG.min}
                    max={WEIGHT_RANGE_KG.max}
                    step="0.1"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="65"
                    className="w-full rounded-none border border-brand-line bg-white px-4 py-3 text-sm font-semibold text-ink placeholder:text-ink/30 focus:border-brand-deep focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sg-height" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-ink/60">
                    {isAr ? 'الطول (سم)' : 'Height (CM)'}
                  </label>
                  <input
                    id="sg-height"
                    type="number"
                    inputMode="numeric"
                    min={HEIGHT_RANGE_CM.min}
                    max={HEIGHT_RANGE_CM.max}
                    step="1"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    placeholder="165"
                    className="w-full rounded-none border border-brand-line bg-white px-4 py-3 text-sm font-semibold text-ink placeholder:text-ink/30 focus:border-brand-deep focus:outline-none"
                  />
                </div>
              </div>

              {fieldError && (
                <p className="mt-3 rounded-none border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {fieldError}
                </p>
              )}

              <button
                type="button"
                onClick={findSize}
                className="us-cta mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-brand px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-brand-hover"
              >
                <Ruler className="h-4 w-4" aria-hidden />
                {isAr ? 'اعرف مقاسي' : 'Find My Size'}
              </button>

              {/* Result */}
              <AnimatePresence mode="wait">
                {result?.status === 'ok' && recommended && (
                  <motion.div
                    key="ok"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.3 }}
                    className="mt-5 rounded-none border border-brand-line bg-brand-mist/50 p-5 text-center"
                  >
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink/55">
                      {isAr ? 'بناءً على وزنك وطولك، بننصحك بـ' : 'Based on your height and weight, we recommend:'}
                    </p>
                    <p className="mt-2 text-5xl font-extrabold tracking-tight text-brand">
                      {recommended.size}
                    </p>
                    {result.note === 'height-upsize' && (
                      <p className="mt-1.5 text-[11px] font-semibold text-ink/50">
                        {isAr
                          ? 'تم تكبير المقاس بمقاس واحد لطولك.'
                          : 'Sized up one step for your height.'}
                      </p>
                    )}
                    {!recommended.exact && (
                      <p className="mt-1.5 text-[11px] font-semibold text-rosewood">
                        {isAr
                          ? `الفستان ده متوفر بمقاسات ${availableSizes.join('، ')} — اخترنا أقرب مقاس.`
                          : `This dress comes in ${availableSizes.join(', ')} — we picked the closest match.`}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(recommended.size)
                        onClose()
                      }}
                      className="us-cta mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-hover"
                    >
                      <Check className="h-4 w-4" aria-hidden />
                      {isAr ? `اختار مقاس ${recommended.size}` : `Select ${recommended.size}`}
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
                    </button>
                    <p className="mt-2.5 text-[11px] text-ink/45">
                      {isAr ? 'تقدر تقفل الدليل وتختار مقاس تاني في أي وقت.' : 'You can close the guide and pick another size anytime.'}
                    </p>
                  </motion.div>
                )}

                {result?.status === 'out-of-range' && (
                  <motion.div
                    key="oor"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.3 }}
                    className="mt-5 rounded-none border border-amber-200 bg-amber-50 p-5 text-center"
                  >
                    <p className="text-sm font-bold text-amber-800">
                      {result.message.startsWith('below-chart')
                        ? isAr
                          ? 'مقاسك أقل من نطاق الدليل — تواصل معانا هنساعدك.'
                          : 'Your size is below our chart range — contact us and we\'ll help.'
                        : isAr
                          ? 'مقاسك أكبر من نطاق الدليل — تواصل معانا للطلب الخاص.'
                          : 'Your size is above our chart range — contact us for a custom order.'}
                    </p>
                    <p className="mt-1.5 text-xs text-amber-700">
                      {isAr ? 'ممكن كمان تختار مقاس يدوي من Selector المقاسات.' : 'You can also pick a size manually from the selector.'}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="border-t border-brand-line bg-white px-6 py-3.5 text-center">
              <p className="text-[11px] leading-relaxed text-ink/45">
                {isAr
                  ? 'المقاسات تقريبية — للمقاسات الخاصة تواصل معانا.'
                  : 'Sizes are approximate — contact us for custom sizing.'}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
