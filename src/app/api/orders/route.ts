import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { checkoutSchema } from '@/lib/validations'
import { ZodError } from 'zod'
import { rateLimitMiddleware } from '@/lib/rate-limit'
import { prisma } from '@/lib/prisma'
import { generateOrderNumber, formatPrice } from '@/lib/utils'
import { sendPushNotificationToAll, isValidSubscription } from '@/lib/web-push'
import { siteConfig } from '@/lib/site'

// Initialize Resend client lazily to avoid build-time errors
function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.warn('[Resend] RESEND_API_KEY not configured - emails will not be sent')
    return null
  }
  try {
    return new Resend(apiKey)
  } catch (e) {
    console.warn('[Resend] Failed to initialize Resend client:', e)
    return null
  }
}

const SYSTEM_SENDER_EMAIL = process.env.SYSTEM_SENDER_EMAIL ?? 'onboarding@resend.dev'
const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export async function POST(request: Request) {
  // --- Step A: Rate Limit Check ---
  let rateLimitResult = null
  try {
    rateLimitResult = await rateLimitMiddleware(request)
  } catch (rateLimitError) {
    console.warn('[RateLimit] Rate limiter failed, continuing without rate limiting:', rateLimitError)
    // Continue without rate limiting if it fails
  }

  if (rateLimitResult && !rateLimitResult.success) {
    return NextResponse.json(
      {
        error: 'Too many requests. Please wait before placing another order.',
        retryAfter: rateLimitResult.headers['Retry-After'],
      },
      {
        status: 429,
        headers: rateLimitResult.headers,
      }
    )
  }

  try {
    // --- Step B: Validation & Creation ---
    const body = await request.json()

    // Validate checkout data
    const validatedData = checkoutSchema.parse(body)

    const { items, ...customerData } = validatedData

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 })
    }

    // Validate stock availability for all items
    const productVariantIds = items.map(item => ({
      productId: item.productId,
      size: item.size,
      color: item.color,
    }))

    const variants = await prisma.productVariant.findMany({
      where: {
        OR: productVariantIds.map(pv => ({
          productId: pv.productId,
          size: pv.size,
          color: pv.color,
        })),
      },
    })

    const outOfStockItems: string[] = []
    const insufficientStockItems: string[] = []

    for (const item of items) {
      const variant = variants.find(
        v => v.productId === item.productId && v.size === item.size && v.color === item.color
      )

      if (!variant) {
        outOfStockItems.push(`${item.productName} (${item.size} / ${item.color})`)
        continue
      }

      if (!variant.available || variant.stock < item.quantity) {
        insufficientStockItems.push(
          `${item.productName} (${item.size} / ${item.color}) - Available: ${variant.stock}, Requested: ${item.quantity}`
        )
      }
    }

    if (outOfStockItems.length > 0) {
      return NextResponse.json(
        {
          error: 'Some items are out of stock',
          details: outOfStockItems,
        },
        { status: 400 }
      )
    }

    if (insufficientStockItems.length > 0) {
      return NextResponse.json(
        {
          error: 'Some items have insufficient stock',
          details: insufficientStockItems,
        },
        { status: 400 }
      )
    }

    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0)

    // Validate voucher if provided
    let voucherCode: string | null = null
    let discountAmount = 0
    const rawCode = (customerData.voucherCode ?? '').trim()
    if (rawCode) {
      const voucher = await prisma.voucher.findUnique({
        where: { code: rawCode.toUpperCase() },
      })

      if (!voucher || !voucher.active) {
        return NextResponse.json({ error: 'Invalid voucher code' }, { status: 400 })
      }

      const now = new Date()
      if (voucher.startsAt && now < voucher.startsAt) {
        return NextResponse.json({ error: 'Voucher not yet active' }, { status: 400 })
      }
      if (voucher.expiresAt && now > voucher.expiresAt) {
        return NextResponse.json({ error: 'Voucher has expired' }, { status: 400 })
      }
      if (voucher.maxUses && voucher.usedCount >= voucher.maxUses) {
        return NextResponse.json({ error: 'Voucher usage limit reached' }, { status: 400 })
      }
      if (subtotal < voucher.minOrderAmount) {
        return NextResponse.json(
          { error: `Minimum order amount for this voucher is ${formatPrice(voucher.minOrderAmount)}` },
          { status: 400 }
        )
      }

      voucherCode = voucher.code
      discountAmount = voucher.discountType === 'PERCENTAGE'
        ? Math.floor(subtotal * (voucher.discountValue / 100))
        : voucher.discountValue
    }

    // Delivery & deposit: express if any item selected it; deposit is part of
    // the product price, never added on top. Standard fee stays unconfirmed.
    const orderDeliveryMethod = items.some((item) => item.deliveryMethod === 'EXPRESS')
      ? 'EXPRESS'
      : 'STANDARD'
    const expressFee = orderDeliveryMethod === 'EXPRESS' ? siteConfig.ordering.expressFee : 0
    const depositAmount = siteConfig.ordering.deposit
    const total = subtotal - discountAmount + expressFee
    const orderNumber = generateOrderNumber()

    // Create order in database with transaction
    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          customerName: customerData.customerName,
          phone: customerData.phone,
          secondaryPhone: customerData.secondaryPhone,
          email: customerData.email,
          address: customerData.address,
          city: customerData.city,
          apartment: customerData.apartment,
          notes: customerData.notes,
          paymentMethod: customerData.paymentMethod,
          status: 'NEW',
          deliveryMethod: orderDeliveryMethod,
          expressFee,
          depositAmount,
          depositStatus: 'PENDING',
          transactionRef: customerData.transactionRef,
          paymentScreenshot: customerData.paymentScreenshot ?? null,
          subtotal,
          voucherCode,
          discountAmount,
          total,
          items: {
            create: items.map((item) => ({
              productId: item.productId,
              productName: item.productName,
              size: item.size,
              color: item.color,
              customNotes: item.customNotes || null,
              deliveryMethod: item.deliveryMethod ?? 'STANDARD',
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
            })),
          },
        },
        include: {
          items: true,
        },
      })

      // Decrement stock for each item
      for (const item of items) {
        await tx.productVariant.updateMany({
          where: {
            productId: item.productId,
            size: item.size,
            color: item.color,
          },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        })
      }

      // Increment voucher usage count
      if (voucherCode) {
        await tx.voucher.update({
          where: { code: voucherCode },
          data: { usedCount: { increment: 1 } },
        })
      }

      return newOrder
    })

    // --- Step C: Send Confirmation Email ---
    // Fire-and-forget: don't block the response on email delivery
    sendOrderConfirmationEmail(order).catch((emailError) => {
      console.error('[Email] Failed to send order confirmation:', emailError)
    })

    // --- Step D: Send Push Notification to Admin ---
    // Fire-and-forget: don't block the response on push notification
    sendNewOrderPushNotification(order).catch((pushError) => {
      console.error('[Push] Failed to send push notification:', pushError)
    })

    // --- Step D2: Persist in-dashboard notification record ---
    // orderId is @unique so retries/duplicates can never create two records.
    prisma.notification.create({
      data: {
        type: 'NEW_ORDER',
        orderId: order.id,
        orderNumber: order.orderNumber,
        title: 'طلب جديد',
        body: `طلب جديد رقم ${order.orderNumber} من ${order.customerName} بقيمة ${formatPrice(order.total)}`,
        data: JSON.stringify({
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          total: order.total,
          paymentMethod: order.paymentMethod,
          depositStatus: order.depositStatus,
        }),
      },
    }).catch((notificationError) => {
      console.error('[Notification] Failed to persist notification record:', notificationError)
    })

    // --- Step E: Response ---
    const responseHeaders: Record<string, string> = rateLimitResult?.headers ? Object.fromEntries(
      Object.entries(rateLimitResult.headers).map(([k, v]) => [k, String(v)])
    ) : {}

    return NextResponse.json(
      {
        orderNumber: order.orderNumber,
        orderId: order.id,
        total: order.total,
        status: order.status,
        message: 'Order placed successfully. Confirmation email sent.',
      },
      { status: 201, headers: responseHeaders }
    )
  } catch (error) {
    console.error('Error creating order:', error)

    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    const errorStack = error instanceof Error ? error.stack : undefined

    const responseHeaders = rateLimitResult?.headers ?? {}

    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400, headers: responseHeaders }
      )
    }

    return NextResponse.json(
      { 
        error: 'Failed to create order', 
        details: errorMessage,
        stack: errorStack 
      },
      { status: 500, headers: responseHeaders }
    )
  }
}

/**
 * Send order confirmation email via Resend
 * Wrapped in try/catch to never block order creation
 */
async function sendOrderConfirmationEmail(order: {
  orderNumber: string
  customerName: string
  email: string
  phone: string
  paymentMethod: string
  transactionRef: string | null
  deliveryMethod: string
  expressFee: number
  depositAmount: number
  items: { productName: string; size: string; color: string; customNotes?: string | null; deliveryMethod?: string; quantity: number; unitPrice: number; totalPrice: number }[]
  subtotal: number
  discountAmount: number
  total: number
  city: string
  createdAt: Date
}) {
  const resend = getResendClient()
  if (!resend) {
    console.log('[Email] Skipping - Resend not configured')
    return
  }

  try {
    const trackingUrl = `${BASE_URL}/track?order=${encodeURIComponent(order.orderNumber)}&phone=${encodeURIComponent(order.phone)}`

    // Simple HTML email to avoid React template issues
    const html = generateOrderEmailHtml({
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      items: order.items,
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      total: order.total,
      city: order.city,
      createdAt: order.createdAt,
      trackingUrl,
      paymentMethod: order.paymentMethod,
      transactionRef: order.transactionRef,
      deliveryMethod: order.deliveryMethod,
      expressFee: order.expressFee,
      depositAmount: order.depositAmount,
    })

    const { data, error } = await resend.emails.send({
      from: SYSTEM_SENDER_EMAIL,
      to: [order.email],
      subject: `Order Received #${order.orderNumber} - LOLO FASHION`,
      html,
    })

    if (error) {
      console.error('[Resend] API error:', error)
      return
    }

    console.log('[Email] Order confirmation sent:', data?.id, 'to', order.email)
  } catch (err) {
    console.error('[Email] Unexpected error sending confirmation:', err)
  }
}

interface OrderEmailItem {
  productName: string
  size: string
  color: string
  customNotes?: string | null
  quantity: number
  totalPrice: number
}

interface OrderEmailData {
  orderNumber: string
  customerName: string
  items: OrderEmailItem[]
  subtotal: number
  discountAmount: number
  total: number
  city: string
  createdAt: Date
  trackingUrl: string
  paymentMethod: string
  transactionRef: string | null
  deliveryMethod: string
  expressFee: number
  depositAmount: number
}

function generateOrderEmailHtml({ orderNumber, customerName, items, subtotal, discountAmount, total, city, createdAt, trackingUrl, paymentMethod, transactionRef, deliveryMethod, expressFee, depositAmount }: OrderEmailData) {
  const formatPrice = (price: number) => new Intl.NumberFormat('en-EG', {
    style: 'currency', currency: 'EGP', minimumFractionDigits: 0, maximumFractionDigits: 0
  }).format(price)

  const formatDate = (date: Date, locale: string) => new Intl.DateTimeFormat(locale, {
    year: 'numeric', month: 'long', day: 'numeric'
  }).format(new Date(date))

  const payMethod = paymentMethod === 'INSTAPAY' ? 'InstaPay' : 'Vodafone Cash'
  const payMethodAr = paymentMethod === 'INSTAPAY' ? 'InstaPay' : 'فودافون كاش'
  const deliveryEn = deliveryMethod === 'EXPRESS' ? 'Express (3–5 days)' : 'Standard (10–15 days)'
  const deliveryAr = deliveryMethod === 'EXPRESS' ? 'سريع (٣–٥ أيام)' : 'عادي (١٠–١٥ يومًا)'

  const ar = {
    dir: 'rtl',
    preheader: `تم تأكيد طلبك رقم ${orderNumber} من LOLO FASHION. تتبعي حالة التوصيل من هنا.`,
    headerTagline: 'تم استلام طلبك — قيد مراجعة العربون',
    greeting: `مرحبًا ${customerName}،`,
    thanks: `شكرًا لطلبك! استلمناه وهو الآن قيد مراجعة العربون — سنؤكده فور التحقق من تحويلك بقيمة ${depositAmount} جنيه.`,
    orderNumber: 'رقم الطلب',
    placedOn: (d: string) => `تم الطلب في ${d}`,
    item: 'المنتج',
    qty: 'الكمية',
    price: 'السعر',
    size: 'المقاس',
    color: 'اللون',
    customization: 'التخصيص',
    subtotal: 'المجموع الفرعي',
    discount: 'الخصم',
    expressFee: 'رسوم التوصيل السريع',
    total: 'الإجمالي',
    deposit: 'العربون',
    depositValue: `${depositAmount} جنيه عبر ${payMethodAr} (مرجع: ${transactionRef ?? '—'}) — يُخصم من سعر المنتجات.`,
    delivery: 'التوصيل',
    deliveryValue: `${deliveryAr} — يتم تأكيد رسوم التوصيل لاحقًا.`,
    shippingTo: 'الشحن إلى',
    track: 'تتبعي طلبك',
    questions: 'لديك استفسار؟',
    support: 'تواصلي مع فريق الدعم',
    footerTagline: 'أزياء نسائية فاخرة — تفضلي بزيارتنا في القاهرة، مصر',
    rights: 'جميع الحقوق محفوظة.',
  }

  const en = {
    dir: 'ltr',
    preheader: `Your LOLO FASHION order #${orderNumber} has been confirmed. Track your delivery here.`,
    headerTagline: 'Order Received — Pending Deposit Verification',
    greeting: `Hi ${customerName},`,
    thanks: `Thank you for your order! We've received it and it's pending deposit verification — we'll confirm it once we verify your ${depositAmount} EGP transfer.`,
    orderNumber: 'Order Number',
    placedOn: (d: string) => `Placed on ${d}`,
    item: 'Item',
    qty: 'Qty',
    price: 'Price',
    size: 'Size',
    color: 'Color',
    customization: 'Customization',
    subtotal: 'Subtotal',
    discount: 'Discount',
    expressFee: 'Express delivery fee',
    total: 'Total',
    deposit: 'Deposit',
    depositValue: `${depositAmount} EGP via ${payMethod} (ref: ${transactionRef ?? '—'}) — deducted from your product price.`,
    delivery: 'Delivery',
    deliveryValue: `${deliveryEn} — delivery fees confirmed separately.`,
    shippingTo: 'Shipping To',
    track: 'Track Your Order',
    questions: 'Questions?',
    support: 'Contact our support team',
    footerTagline: "Premium Women's Fashion — Visit us in Cairo, Egypt",
    rights: 'All rights reserved.',
  }

  const renderBody = (s: typeof ar, dateLocale: string) => {
    const alignEnd = s.dir === 'rtl' ? 'left' : 'right'
    const alignStart = s.dir === 'rtl' ? 'right' : 'left'
    return `
            <p style="margin:0 0 24px;font-size:16px;color:#29232A;">${s.greeting}</p>
            <p style="margin:0 0 24px;font-size:16px;color:#29232A;">${s.thanks}</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
              <tr>
                <td align="center" style="background:#F7F4F2;border-radius:8px;padding:16px 24px;">
                  <p style="margin:0 0 4px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em;color:#766B72;">${s.orderNumber}</p>
                  <p dir="ltr" style="margin:0;font-size:24px;font-weight:700;letter-spacing:-0.02em;color:#29232A;">${orderNumber}</p>
                  <p style="margin:8px 0 0;font-size:13px;color:#766B72;">${s.placedOn(formatDate(createdAt, dateLocale))}</p>
                </td>
              </tr>
            </table>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:24px;" dir="${s.dir}">
              <thead>
                <tr>
                  <th style="padding:12px 16px;text-align:${alignStart};font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#766B72;border-bottom:2px solid #A86F7C;">${s.item}</th>
                  <th style="padding:12px 16px;text-align:center;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#766B72;border-bottom:2px solid #A86F7C;">${s.qty}</th>
                  <th style="padding:12px 16px;text-align:${alignEnd};font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#766B72;border-bottom:2px solid #A86F7C;">${s.price}</th>
                </tr>
              </thead>
              <tbody>
                ${items.map((item: OrderEmailItem) => `
                <tr style="border-bottom:1px solid #E7DDE1;">
                  <td style="padding:16px;vertical-align:top;">
                    <p style="margin:0 0 4px;font-size:15px;font-weight:600;color:#29232A;">${item.productName}</p>
                    <p dir="ltr" style="margin:0;font-size:13px;color:#766B72;">${s.size}: ${item.size} • ${s.color}: ${item.color}${item.customNotes ? `<br><span dir="auto" style="color:#54263D;">${s.customization}: ${item.customNotes}</span>` : ''}</p>
                  </td>
                  <td style="padding:16px;text-align:center;font-size:15px;font-weight:500;color:#29232A;vertical-align:middle;">${item.quantity}</td>
                  <td style="padding:16px;text-align:${alignEnd};font-size:15px;font-weight:600;color:#29232A;vertical-align:middle;" dir="ltr">${formatPrice(item.totalPrice)}</td>
                </tr>
                `).join('')}
              </tbody>
            </table>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:24px;background:#F7F4F2;border-radius:8px;overflow:hidden;" dir="${s.dir}">
              <tbody>
                <tr>
                  <td style="padding:12px 16px;width:60%;"><p style="margin:0;font-size:14px;color:#766B72;">${s.subtotal}</p></td>
                  <td style="padding:12px 16px;text-align:${alignEnd};width:40%;" dir="ltr"><p style="margin:0;font-size:14px;font-weight:500;color:#29232A;">${formatPrice(subtotal)}</p></td>
                </tr>
                ${discountAmount > 0 ? `
                <tr>
                  <td style="padding:12px 16px;"><p style="margin:0;font-size:14px;color:#A86F7C;">${s.discount}</p></td>
                  <td style="padding:12px 16px;text-align:${alignEnd};" dir="ltr"><p style="margin:0;font-size:14px;font-weight:500;color:#A86F7C;">-${formatPrice(discountAmount)}</p></td>
                </tr>` : ''}
            ${expressFee > 0 ? `
                <tr>
                  <td style="padding:12px 16px;"><p style="margin:0;font-size:14px;color:#766B72;">${s.expressFee}</p></td>
                  <td style="padding:12px 16px;text-align:${alignEnd};" dir="ltr"><p style="margin:0;font-size:14px;font-weight:500;color:#29232A;">+${formatPrice(expressFee)}</p></td>
                </tr>` : ''}
                <tr>
                  <td style="padding:16px;border-top:2px solid #A86F7C;"><p style="margin:0;font-size:16px;font-weight:600;color:#29232A;">${s.total}</p></td>
                  <td style="padding:16px;text-align:${alignEnd};border-top:2px solid #A86F7C;" dir="ltr"><p style="margin:0;font-size:18px;font-weight:700;color:#29232A;">${formatPrice(total)}</p></td>
                </tr>
              </tbody>
            </table>
            <p dir="auto" style="margin:0 0 8px;font-size:14px;color:#29232A;"><strong>${s.deposit}:</strong> ${s.depositValue}</p>
            <p dir="auto" style="margin:0 0 24px;font-size:14px;color:#766B72;"><strong>${s.delivery}:</strong> ${s.deliveryValue}</p>
            <div style="background:#F7F4F2;border-radius:8px;padding:16px;margin-bottom:24px;">
              <p style="margin:0 0 8px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#766B72;">${s.shippingTo}</p>
              <p style="margin:0;font-size:14px;color:#29232A;">${customerName}<br>${city}</p>
            </div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td align="center">
                  <a href="${trackingUrl}" style="display:inline-block;background:#54263D;color:#FFFFFF;text-decoration:none;padding:16px 32px;border-radius:9999px;font-size:15px;font-weight:600;letter-spacing:0.02em;">${s.track}</a>
                </td>
              </tr>
            </table>
            <p style="margin:24px 0 0;font-size:13px;color:#766B72;text-align:center;">${s.questions} <a href="mailto:lolofashion@gmail.com" style="color:#29232A;text-decoration:none;">${s.support}</a></p>
    `
  }

  return `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Order Confirmation - LOLO FASHION</title>
</head>
<body style="margin:0;padding:40px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Segoe UI',Tahoma,sans-serif;background:#F7F4F2;color:#29232A;line-height:1.6;">
  <div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:#F7F4F2;">
    ${ar.preheader}
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F4F2;padding:40px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" maxWidth="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1);overflow:hidden;">
        <tr>
          <td style="background:#54263D;padding:32px 24px;text-align:center;">
            <h1 style="margin:0;font-size:28px;font-weight:700;letter-spacing:-0.02em;color:#fff;">LOLO FASHION</h1>
            <p style="margin:8px 0 0;font-size:14px;font-weight:500;color:#A86F7C;text-transform:uppercase;letter-spacing:0.1em;">${ar.headerTagline}<br><span dir="ltr" style="font-size:12px;text-transform:none;letter-spacing:0;">${en.headerTagline}</span></p>
          </td>
        </tr>
        <tr>
          <td style="padding:32px 24px 8px;" dir="rtl">
            ${renderBody(ar, 'ar-EG')}
          </td>
        </tr>
        <tr>
          <td style="padding:24px 24px 32px;border-top:1px solid #E7DDE1;" dir="ltr">
            ${renderBody(en, 'en-EG')}
          </td>
        </tr>
        <tr>
          <td style="background:#F7F4F2;padding:24px;text-align:center;border-top:1px solid #E7DDE1;">
            <p style="margin:0 0 8px;font-size:13px;font-weight:500;color:#29232A;">LOLO FASHION</p>
            <p style="margin:0 0 16px;font-size:12px;color:#766B72;">${ar.footerTagline}<br><span dir="ltr">${en.footerTagline}</span></p>
            <div style="display:flex;justify-content:center;gap:16px;">
              <a href="https://www.instagram.com/lolo_fashion.eg/" style="color:#766B72;text-decoration:none;font-size:12px;">Instagram</a>
              <a href="https://www.facebook.com/people/Lolo-fashion/100076376313096/" style="color:#766B72;text-decoration:none;font-size:12px;">Facebook</a>
              <a href="https://www.tiktok.com/@lolofashion2467" style="color:#766B72;text-decoration:none;font-size:12px;">TikTok</a>
            </div>
            <p style="margin:16px 0 0;font-size:11px;color:#766B72;">© ${new Date().getFullYear()} LOLO FASHION. ${ar.rights} ${en.rights}</p>
          </td>
        </tr>
      </table>
    </td></tr></table>
</body>
</html>
  `
}

/**
 * Send push notification to all subscribed admins for new order
 */
async function sendNewOrderPushNotification(order: {
  id: string
  orderNumber: string
  customerName: string
  total: number
  city: string
  paymentMethod?: string | null
  depositStatus?: string | null
  items: { productName: string; quantity: number }[]
}) {
  try {
    // Get all active push subscriptions for admins
    const subscriptions = await prisma.pushSubscription.findMany({
      where: { active: true },
      include: { admin: true },
    })

    if (subscriptions.length === 0) {
      console.log('[Push] No active subscriptions found')
      return
    }

    // Format notification payload (Arabic-first — admin default locale is ar)
    const payload = {
      title: 'طلب جديد!',
      body: `لديك طلب جديد رقم ${order.orderNumber} من ${order.customerName} بقيمة ${formatPrice(order.total)}`,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: `order-${order.orderNumber}`,
      url: `/admin/orders/${order.id}`,
      data: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        total: order.total,
        items: order.items,
      },
    }

    // Convert to subscription format expected by web-push
    const webPushSubscriptions = subscriptions
      .map((sub) => ({
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      }))
      .filter(isValidSubscription)

    if (webPushSubscriptions.length === 0) {
      console.log('[Push] No valid subscriptions found')
      return
    }

    // Send to all subscriptions
    const result = await sendPushNotificationToAll(webPushSubscriptions, payload)
    console.log(`[Push] Sent notifications: ${result.success} success, ${result.failed} failed`)
  } catch (error) {
    console.error('[Push] Failed to send new order notification:', error)
  }
}