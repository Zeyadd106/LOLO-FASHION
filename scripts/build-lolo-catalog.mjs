/**
 * scripts/build-lolo-catalog.mjs
 * ==============================
 * LOLO FASHION catalog builder.
 *
 * Scans public/images/products/Evening dresses/ and generates the product
 * catalog from the actual image filenames:
 *   - Product names are derived from filenames + the "Evening dresses" folder.
 *   - Colors are identified from filenames (misspellings normalized).
 *   - Prices come from the LOLO color-based EGP price table.
 *   - Files that share the same base name (e.g. babypink.jpeg / babypink2.jpeg)
 *     are grouped into a single product gallery.
 *
 * Outputs:
 *   - products.json  (repo root — single source of truth for the catalog)
 *   - Prisma DB      (categories, products, variants, images — idempotent)
 *
 * Run with: node scripts/build-lolo-catalog.mjs
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(process.cwd(), 'public', 'images', 'products', 'Evening dresses')
const OUT_FILE = path.join(process.cwd(), 'products.json')

// LOLO FASHION color-based pricing (EGP)
const COLOR_PRICE = {
  'Red': 3450,
  'Navy Blue': 2950,
  'Mauve': 2850,
  'Olive': 2750,
  'Baby Pink': 2950,
  'Brown': 3550,
  'Lavender': 3450,
  'Burgundy': 3250,
  'Baby Blue': 2450,
}

// Filename (lowercase, no extension) -> canonical color name.
// Misspellings in the source filenames are normalized here.
const FILE_COLOR_MAP = {
  red: 'Red',
  navy: 'Navy Blue',
  movve: 'Mauve',
  olive: 'Olive',
  babypink: 'Baby Pink',
  brown: 'Brown',
  lavander: 'Lavender',
  burgundy: 'Burgundy',
  babyblue: 'Baby Blue',
}

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp'])
const CATEGORY = {
  name: 'Evening Dresses',
  slug: 'evening-dresses',
  description: 'Elegant evening dresses in a range of refined colors.',
}
const SIZES = ['XS', 'S', 'M', 'L', 'XL']

function weightRangeForSize(size) {
  switch (size) {
    case 'S': return { weightMin: 45, weightMax: 60 }
    case 'M': return { weightMin: 55, weightMax: 70 }
    case 'L': return { weightMin: 70, weightMax: 85 }
    case 'XL': return { weightMin: 85, weightMax: 100 }
    case 'XXL': return { weightMin: 100, weightMax: 120 }
    default: return { weightMin: 45, weightMax: 60 }
  }
}

function colorSlug(color) {
  return color.toLowerCase().replace(/\s+/g, '-')
}

function naturalSort(a, b) {
  return a.toLowerCase().localeCompare(b.toLowerCase(), undefined, { numeric: true })
}

function main() {
  if (!fs.existsSync(ROOT)) {
    console.error(`Products directory not found: ${ROOT}`)
    process.exit(1)
  }

  const files = fs
    .readdirSync(ROOT, { withFileTypes: true })
    .filter((e) => e.isFile() && IMAGE_EXTENSIONS.has(path.extname(e.name).toLowerCase()))
    .map((e) => e.name)
    .sort(naturalSort)

  // Group files into products: strip a trailing numeric suffix so that
  // e.g. "babypink.jpeg" and "babypink2.jpeg" become gallery images of one product.
  const groups = new Map() // baseKey -> { color, files: [] }
  const flagged = []

  for (const file of files) {
    const base = path.basename(file, path.extname(file)).toLowerCase()
    const baseKey = base.replace(/\d+$/, '')
    const color = FILE_COLOR_MAP[baseKey]
    if (!color) {
      flagged.push({ file, reason: 'Color could not be identified from filename' })
      continue
    }
    if (!groups.has(baseKey)) groups.set(baseKey, { color, files: [] })
    groups.get(baseKey).files.push(file)
  }

  const products = []
  for (const [baseKey, group] of [...groups.entries()].sort((a, b) =>
    a[1].color.localeCompare(b[1].color),
  )) {
    const color = group.color
    const price = COLOR_PRICE[color]
    if (price === undefined) {
      flagged.push({ file: group.files.join(', '), reason: `No price defined for color "${color}"` })
      continue
    }
    const slug = `evening-dress-${colorSlug(color)}`
    const name = `${color} Evening Dress`
    const images = group.files.map((file) => ({
      file,
      url: `/images/products/Evening dresses/${file}`,
    }))
    products.push({
      id: slug,
      name,
      slug,
      category: CATEGORY.name,
      categorySlug: CATEGORY.slug,
      price,
      currency: 'EGP',
      color,
      description: `Elegant ${color.toLowerCase()} evening dress.`,
      mainImage: images[0].url,
      gallery: images.map((i) => i.url),
      sizes: SIZES,
      featured: true,
      newArrival: true,
      available: true,
    })
  }

  const catalog = {
    brand: 'LOLO FASHION',
    generatedAt: new Date().toISOString(),
    sourceDirectory: '/images/products/Evening dresses/',
    category: CATEGORY,
    products,
    flaggedForReview: flagged,
  }

  fs.writeFileSync(OUT_FILE, JSON.stringify(catalog, null, 2) + '\n', 'utf8')
  console.log(`Wrote ${products.length} products to ${OUT_FILE}`)
  console.log(`Total images: ${products.reduce((n, p) => n + p.gallery.length, 0)}`)
  if (flagged.length) {
    console.log('Flagged for manual review:')
    flagged.forEach((f) => console.log(`  - ${f.file}: ${f.reason}`))
  }
  return catalog
}

async function syncDb(catalog) {
  const prisma = new PrismaClient()
  try {
    // Replace the old catalog entirely (old products reference removed images).
    await prisma.productImage.deleteMany()
    await prisma.productVariant.deleteMany()
    await prisma.product.deleteMany()
    await prisma.category.deleteMany()

    const category = await prisma.category.create({
      data: {
        name: catalog.category.name,
        slug: catalog.category.slug,
        description: catalog.category.description,
        image: catalog.products[0]?.mainImage ?? null,
        active: true,
      },
    })
    console.log(`Category: ${category.name} (${category.slug})`)

    for (const p of catalog.products) {
      const product = await prisma.product.create({
        data: {
          id: p.id,
          name: p.name,
          slug: p.slug,
          description: p.description,
          price: p.price,
          categoryId: category.id,
          featured: p.featured,
          newArrival: p.newArrival,
          available: p.available,
          images: {
            create: p.gallery.map((url, index) => ({
              imageUrl: url,
              cardUrl: url,
              thumbUrl: url,
              alt: `${p.name} — image ${index + 1}`,
              sortOrder: index,
              isPrimary: index === 0,
            })),
          },
          variants: {
            create: p.sizes.map((size, i) => ({
              size,
              color: p.color,
              stock: 10,
              weightMin: weightRangeForSize(size).weightMin,
              weightMax: weightRangeForSize(size).weightMax,
              available: true,
            })),
          },
        },
      })
      console.log(`  Product: ${product.name} — ${product.price} EGP — ${p.gallery.length} image(s)`)
    }

    // Ensure an admin user exists for the admin panel.
    const email = 'admin@lolofashion.com'
    const existing = await prisma.adminUser.findUnique({ where: { email } })
    if (!existing) {
      const password = process.env.ADMIN_PASSWORD || 'admin123'
      await prisma.adminUser.create({
        data: {
          email,
          password: await bcrypt.hash(password, 10),
          name: 'Admin User',
          role: 'admin',
          active: true,
        },
      })
      console.log(`Admin user created: ${email}`)
    }
  } finally {
    await prisma.$disconnect()
  }
}

const catalog = main()
syncDb(catalog).catch((err) => {
  console.error('DB sync failed:', err)
  process.exit(1)
})
