'use client'

import { useState, useCallback, useEffect, useMemo, useTransition } from 'react'
import { useForm, useFieldArray, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Link from 'next/link'
import Image from 'next/image'
import { useTranslation } from '@/hooks/use-translation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CategoryOption {
  id: string
  name: string
  slug: string
}

const buildProductSchema = (t: (key: string) => string) =>
  z.object({
    name: z.string().min(2, t('admin.errNameRequired')),
    slug: z.string().min(2, t('admin.errSlugRequired')),
    description: z.string().min(10, t('admin.errDescRequired')),
    price: z.coerce.number().positive(t('admin.errPricePositive')),
    salePrice: z.coerce.number().nonnegative().optional().nullable(),
    categoryId: z.string().min(1, t('admin.errCategoryRequired')),
    material: z.string().optional(),
    fit: z.string().optional(),
    careInstructions: z.string().optional(),
    featured: z.boolean().default(false),
    bestSeller: z.boolean().default(false),
    newArrival: z.boolean().default(false),
    active: z.boolean().default(true),
  })

type ProductFormValues = {
  name: string
  slug: string
  description: string
  price: number
  salePrice?: number | null
  categoryId: string
  material?: string
  fit?: string
  careInstructions?: string
  featured: boolean
  bestSeller: boolean
  newArrival: boolean
  active: boolean
  images: {
    url: string
    cardUrl: string
    thumbUrl: string
    alt: string
  }[]
  variants: {
    size: string
    color: string
    stock: number
    weightMin?: number | string | null
    weightMax?: number | string | null
  }[]
}

interface ProductImageLike {
  url: string
  cardUrl?: string | null
  thumbUrl?: string | null
  alt?: string | null
}

interface ProductVariantLike {
  size: string
  color: string
  stock: number
  weightMin?: number | string | null
  weightMax?: number | string | null
}

interface ProductLike {
  id?: string
  name?: string
  slug?: string
  description?: string
  price?: number
  salePrice?: number | null
  categoryId?: string
  material?: string | null
  fit?: string | null
  careInstructions?: string | null
  featured?: boolean | null
  bestSeller?: boolean | null
  newArrival?: boolean | null
  active?: boolean | null
  images?: ProductImageLike[] | null
  variants?: ProductVariantLike[] | null
}

interface CategoryLike {
  id: string
  name: string
  slug: string
}

interface ProductFormProps {
  mode: 'create' | 'edit'
  productId?: string
  initialProduct?: ProductLike
  onSuccess: () => void
}

export function ProductForm({ mode, productId, initialProduct, onSuccess }: ProductFormProps) {
  const { t, locale } = useTranslation()
  const isAr = locale === 'ar'
  const productSchema = useMemo(() => buildProductSchema(t), [t])
  const [isPending] = useTransition()
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)

  const defaultValues: ProductFormValues = {
    name: '',
    slug: '',
    description: '',
    price: 0,
    salePrice: null,
    categoryId: '',
    material: undefined,
    fit: undefined,
    careInstructions: undefined,
    featured: false,
    bestSeller: false,
    newArrival: false,
    active: true,
    images: [],
    variants: [],
  }

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ProductFormValues>({
    // Cast resolver to keep the generic aligned with our values type.
    resolver: zodResolver(productSchema) as unknown as Resolver<ProductFormValues>,
    defaultValues,
  })

  const { fields: imageFields, append: appendImage, remove: removeImage, move: moveImage, replace: replaceImages } =
    useFieldArray({
      control,
      name: 'images',
    })

  const { fields: variantFields, append: appendVariant, remove: removeVariant, replace: replaceVariants } =
    useFieldArray({
      control,
      name: 'variants',
    })

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/categories')
      const data: unknown = await res.json()
      if (Array.isArray(data)) {
        setCategories(
          (data as CategoryLike[]).map((c) => ({ id: c.id, name: c.name, slug: c.slug })),
        )
      }
    } catch (err) {
      console.error('Failed to load categories', err)
    }
  }, [])

  const populateProduct = useCallback(
    (product: ProductLike) => {
      setValue('name', product.name ?? '')
      setValue('slug', product.slug ?? '')
      setValue('description', product.description ?? '')
      setValue('price', product.price ?? 0)
      setValue('salePrice', product.salePrice ?? null)
      setValue('categoryId', product.categoryId ?? '')
      setValue('material', product.material ?? '')
      setValue('fit', product.fit ?? '')
      setValue('careInstructions', product.careInstructions ?? '')
      setValue('featured', !!product.featured)
      setValue('bestSeller', !!product.bestSeller)
      setValue('newArrival', !!product.newArrival)
      setValue('active', product.active ?? true)

      const images = (product.images ?? []).map((img) => ({
        url: img.url,
        cardUrl: img.cardUrl ?? img.url,
        thumbUrl: img.thumbUrl ?? img.url,
        alt: img.alt ?? '',
      }))
      replaceImages(images)

      replaceVariants(
        (product.variants ?? []).map((v) => ({
          size: v.size,
          color: v.color,
          stock: v.stock,
          weightMin: v.weightMin ?? null,
          weightMax: v.weightMax ?? null,
        })),
      )
    },
    [setValue, replaceImages, replaceVariants],
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCategories()
      if (mode === 'edit' && initialProduct) {
        populateProduct(initialProduct)
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [mode, initialProduct, fetchCategories, populateProduct])

  const onSubmit = async (values: ProductFormValues) => {
    setMessage(null)
    const images = imageFields.map((img) => ({
      url: img.url,
      cardUrl: img.cardUrl || img.url,
      thumbUrl: img.thumbUrl || img.url,
      alt: img.alt || values.name,
    }))
    const variants = variantFields.map((v) => ({
      size: v.size,
      color: v.color,
      stock: parseInt(String(v.stock || 0)),
      weightMin: v.weightMin ? parseFloat(String(v.weightMin)) : null,
      weightMax: v.weightMax ? parseFloat(String(v.weightMax)) : null,
    }))

    const body: Record<string, unknown> = {
      ...values,
      salePrice: values.salePrice || null,
      material: values.material || null,
      fit: values.fit || null,
      careInstructions: values.careInstructions || null,
      images,
      variants,
    }

    try {
      if (mode === 'create') {
        const res = await fetch('/api/admin/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) throw new Error(await res.text())
      } else {
        const res = await fetch(`/api/admin/products/${productId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) throw new Error(await res.text())
      }
      setMessage({ kind: 'success', text: t('admin.productSaved') })
      setTimeout(() => onSuccess(), 800)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : null
      setMessage({ kind: 'error', text: message || t('admin.productSaveFailed') })
    }
  }

  const addBlankImage = () => {
    appendImage({ url: '', cardUrl: '', thumbUrl: '', alt: '' })
  }

  const addBlankVariant = () => {
    appendVariant({ size: '', color: '', stock: 0, weightMin: null, weightMax: null })
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">
            {mode === 'create' ? t('admin.createProduct') : t('admin.editProduct')}
          </h1>
          <p className="text-[#29232A]/60 text-sm">
            {mode === 'create' ? t('admin.manageProducts') : t('admin.editProductDesc')}
          </p>
        </div>
        <Link href="/admin/products">
          <Button variant="outline">{t('common.back')}</Button>
        </Link>
      </div>

      {message && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            message.kind === 'success'
              ? 'border-green-200 bg-green-50 text-green-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold mb-2 text-[#29232A]/80">
              {t('admin.productName')}
            </label>
            <Input
              {...register('name')}
              placeholder={isAr ? 'مثال: فستان سهرة أحمر' : 'e.g. Red Evening Dress'}
              className={cn('bg-[#54263D]/5 border-[#29232A]/20 focus:border-[#29232A]', errors.name && 'border-red-500')}
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-[#29232A]/80">
              {t('admin.urlSlug')}
            </label>
            <Input
              {...register('slug')}
              placeholder="e.g. red-evening-dress"
              className={cn('bg-[#54263D]/5 border-[#29232A]/20 focus:border-[#29232A]', errors.slug && 'border-red-500')}
            />
            {errors.slug && <p className="mt-1 text-xs text-red-600">{errors.slug.message}</p>}
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-semibold mb-2 text-[#29232A]/80">
              {t('product.description')}
            </label>
            <Textarea
              {...register('description')}
              rows={4}
              className={cn('bg-[#54263D]/5 border-[#29232A]/20 focus:border-[#29232A]', errors.description && 'border-red-500')}
            />
            {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-[#29232A]/80">
              {t('product.price')}
            </label>
            <div className="relative">
              <Input
                {...register('price')}
                type="number"
                placeholder="0"
                className="ps-9 bg-[#54263D]/5 border-[#29232A]/20 focus:border-[#29232A]"
              />
              <span className="absolute start-3 top-1/2 -translate-y-1/2 text-[#29232A]/40 text-sm">EGP</span>
            </div>
            {errors.price && <p className="mt-1 text-xs text-red-600">{errors.price.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-[#29232A]/80">
              {t('product.salePrice')} {t('admin.optional')}
            </label>
            <Input
              {...register('salePrice')}
              type="number"
              placeholder="0"
              className="bg-[#54263D]/5 border-[#29232A]/20 focus:border-[#29232A]"
            />
            {errors.salePrice && <p className="mt-1 text-xs text-red-600">{errors.salePrice.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-[#29232A]/80">
              {t('admin.category')}
            </label>
            <Select
              {...register('categoryId')}
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              className="w-full"
            />
            {errors.categoryId && <p className="mt-1 text-xs text-red-600">{errors.categoryId.message}</p>}
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-semibold mb-2 text-[#29232A]/80">
              {t('product.material')}
            </label>
            <Input {...register('material')} placeholder={isAr ? 'مثال: قطن ١٠٠٪' : 'e.g. 100% Cotton'} className="bg-[#54263D]/5 border-[#29232A]/20" />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-[#29232A]/80">{t('product.fit')}</label>
            <Input {...register('fit')} placeholder={isAr ? 'مثال: قصّة كلاسيكية' : 'e.g. Classic Fit'} className="bg-[#54263D]/5 border-[#29232A]/20" />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-[#29232A]/80">{t('product.careInstructions')}</label>
            <Input {...register('careInstructions')} className="bg-[#54263D]/5 border-[#29232A]/20" />
          </div>
        </div>

        {/* Flags */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          {(
            [
              { key: 'featured', label: t('admin.featured') },
              { key: 'bestSeller', label: t('admin.bestSeller') },
              { key: 'newArrival', label: t('admin.new') },
              { key: 'active', label: t('admin.active') },
            ] as const
          ).map((flag) => (
            <div key={flag.key} className="flex items-center gap-2">
              <input
                type="checkbox"
                {...register(flag.key)}
                className="w-4 h-4 rounded border-[#29232A]/30 text-[#29232A] focus:ring-[#29232A] bg-[#54263D]/5 checked:bg-[#54263D] checked:border-[#29232A]"
              />
              <label className="text-sm text-[#29232A]/70 cursor-pointer">{flag.label}</label>
            </div>
          ))}
        </div>

        {/* Image Gallery */}
        <section className="border border-[#29232A]/10 rounded-xl p-6 bg-[#F8EFF0]/60">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm">{t('admin.productImages')}</h3>
            <p className="text-xs text-[#29232A]/50">{t('admin.primaryImageHint')}</p>
          </div>

          <div className="space-y-3">
            {imageFields.map((field, index) => {
              const isFirst = index === 0
              return (
                <div
                  key={field.id}
                  className="flex flex-wrap items-center gap-3 p-3 bg-white rounded-lg border border-[#29232A]/10"
                >
                  <div className="relative w-24 h-24 rounded-lg overflow-hidden flex-shrink-0 bg-[#F8EFF0]">
                    {field.url ? (
                      <Image
                        src={field.url}
                        alt={field.alt || (isAr ? 'المنتج' : 'Product')}
                        fill
                        className="object-cover"
                        sizes="96px"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-[#29232A]/30 text-[10px]">
                        {t('common.noImage')}
                      </div>
                    )}
                    {isFirst && (
                      <span className="absolute top-1 start-1 z-10 rounded-full bg-[#54263D] text-white text-[10px] px-1.5 py-0.5 font-bold uppercase">
                        {t('admin.primary')}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-48 space-y-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Input
                        {...register(`images.${index}.url`)}
                        placeholder={t('admin.galleryImageUrl')}
                        className="text-xs bg-[#54263D]/5 border-[#29232A]/20 p-2"
                      />
                      <Input
                        {...register(`images.${index}.cardUrl`)}
                        placeholder={t('admin.cardImageUrl')}
                        className="text-xs bg-[#54263D]/5 border-[#29232A]/20 p-2"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Input
                        {...register(`images.${index}.thumbUrl`)}
                        placeholder={t('admin.thumbImageUrl')}
                        className="text-xs bg-[#54263D]/5 border-[#29232A]/20 p-2"
                      />
                      <Input
                        {...register(`images.${index}.alt`)}
                        placeholder={t('admin.altText')}
                        className="text-xs bg-[#54263D]/5 border-[#29232A]/20 p-2"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => moveImage(index, index - 1)}
                        className="p-1.5 hover:bg-[#54263D]/10 rounded transition-colors"
                        aria-label={t('admin.moveUp')}
                      >
                        <ArrowUp className="h-3 w-3 text-[#29232A]/60" />
                      </button>
                    )}
                    {index < imageFields.length - 1 && (
                      <button
                        type="button"
                        onClick={() => moveImage(index, index + 1)}
                        className="p-1.5 hover:bg-[#54263D]/10 rounded transition-colors"
                        aria-label={t('admin.moveDown')}
                      >
                        <ArrowDown className="h-3 w-3 text-[#29232A]/60" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="p-1.5 hover:bg-[#54263D]/10 rounded text-red-600 transition-colors"
                      aria-label={t('admin.removeImage')}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )
            })}
            {imageFields.length === 0 && (
              <p className="text-xs text-[#29232A]/50 text-center py-4">{t('admin.noImages')}</p>
            )}
          </div>

          <div className="mt-4 flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addBlankImage}
              className="text-xs px-3 py-2"
            >
              <Plus className="h-3 w-3 me-1.5 rtl:-scale-x-100" /> {t('admin.addImage')}
            </Button>
          </div>
        </section>

        {/* Variants */}
        <section className="border border-[#29232A]/10 rounded-xl p-6 bg-[#F8EFF0]/60">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm">{t('admin.sizesColours')}</h3>
            <p className="text-xs text-[#29232A]/50">{t('admin.variantHint')}</p>
          </div>

          <div className="space-y-2">
            {variantFields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                <Input
                  {...register(`variants.${index}.size`)}
                  placeholder={t('product.size')}
                  className="text-xs bg-[#54263D]/5 border-[#29232A]/20 p-2"
                />
                <Input
                  {...register(`variants.${index}.color`)}
                  placeholder={t('admin.colour')}
                  className="text-xs bg-[#54263D]/5 border-[#29232A]/20 p-2"
                />
                <Input
                  {...register(`variants.${index}.stock`)}
                  type="number"
                  placeholder={t('admin.stock')}
                  className="text-xs bg-[#54263D]/5 border-[#29232A]/20 p-2"
                />
                <button
                  type="button"
                  onClick={() => removeVariant(index)}
                  className="p-1.5 hover:bg-[#54263D]/10 rounded text-red-600"
                  aria-label={t('admin.removeVariant')}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            {variantFields.length === 0 && (
              <p className="text-xs text-[#29232A]/50 text-center py-4">{t('admin.noVariants')}</p>
            )}
          </div>

          <div className="mt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addBlankVariant}
              className="text-xs px-3 py-2"
            >
              <Plus className="h-3 w-3 me-1.5 rtl:-scale-x-100" /> {t('admin.addVariant')}
            </Button>
          </div>
        </section>

        <div className="pt-6 flex gap-3">
          <Button
            type="submit"
            disabled={isPending}
            className="bg-[#54263D] text-white hover:bg-[#3B1C2B] px-8"
          >
            {isPending ? t('admin.saving') : mode === 'create' ? t('admin.addProduct') : t('admin.saveChanges')}
          </Button>
        </div>
      </form>
    </div>
  )
}
