/**
 * Order Confirmation Email Template
 *
 * A clean, responsive React email template for LOLO FASHION
 * compatible with Resend's React email rendering.
 */

import { formatPrice, formatDate } from '@/lib/utils'

interface OrderConfirmationEmailProps {
  orderNumber: string
  customerName: string
  items: {
    productName: string
    size: string
    color: string
    quantity: number
    unitPrice: number
    totalPrice: number
  }[]
  subtotal: number
  discountAmount: number
  total: number
  city: string
  createdAt: Date
  trackingUrl: string
}

const brandColor = '#54263D'
const goldColor = '#A86F7C'
const textColor = '#29232A'
const mutedColor = '#766B72'
const bgColor = '#F7F4F2'
const white = '#FFFFFF'
const borderColor = '#E7DDE1'

// Base styles
const baseStyles = {
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  lineHeight: 1.6,
  color: textColor,
}

const containerStyle: React.CSSProperties = {
  maxWidth: '600px',
  margin: '0 auto',
  backgroundColor: white,
  borderRadius: '12px',
  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
  overflow: 'hidden',
}

const headerStyle: React.CSSProperties = {
  backgroundColor: brandColor,
  padding: '32px 24px',
  textAlign: 'center',
}

const logoStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '28px',
  fontWeight: 700,
  letterSpacing: '-0.02em',
  color: white,
}

const taglineStyle: React.CSSProperties = {
  margin: '8px 0 0',
  fontSize: '14px',
  fontWeight: 500,
  color: goldColor,
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
}

const contentStyle: React.CSSProperties = {
  padding: '32px 24px',
}

const greetingStyle: React.CSSProperties = {
  margin: '0 0 24px',
  fontSize: '16px',
  color: textColor,
}

const textStyle: React.CSSProperties = {
  margin: '0 0 24px',
  fontSize: '16px',
  color: textColor,
}

const orderBadgeStyle: React.CSSProperties = {
  backgroundColor: '#F7F4F2',
  borderRadius: '8px',
  padding: '16px 24px',
  marginBottom: '24px',
  textAlign: 'center',
}

const badgeLabelStyle: React.CSSProperties = {
  margin: '0 0 4px',
  fontSize: '12px',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  color: mutedColor,
}

const orderNumberStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '24px',
  fontWeight: 700,
  letterSpacing: '-0.02em',
  color: brandColor,
}

const badgeDateStyle: React.CSSProperties = {
  margin: '8px 0 0',
  fontSize: '13px',
  color: mutedColor,
}

const itemsTableStyle: React.CSSProperties = {
  borderCollapse: 'collapse',
  width: '100%',
  marginBottom: '24px',
}

const tableHeaderCellStyle: React.CSSProperties = {
  padding: '12px 16px',
  fontSize: '12px',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: mutedColor,
  borderBottom: `2px solid ${brandColor}`,
}

const tableCellCenterStyle: React.CSSProperties = {
  ...tableHeaderCellStyle,
  textAlign: 'center',
}

const tableCellRightStyle: React.CSSProperties = {
  ...tableHeaderCellStyle,
  textAlign: 'right',
}

const tableRowStyle: React.CSSProperties = {
  borderBottom: `1px solid ${borderColor}`,
}

const tableCellStyle: React.CSSProperties = {
  padding: '16px',
  verticalAlign: 'top',
}

const tableCellCenter: React.CSSProperties = {
  padding: '16px',
  textAlign: 'center',
  verticalAlign: 'middle',
}

const tableCellRight: React.CSSProperties = {
  padding: '16px',
  textAlign: 'right',
  verticalAlign: 'middle',
}

const itemNameStyle: React.CSSProperties = {
  margin: '0 0 4px',
  fontSize: '15px',
  fontWeight: 600,
  color: textColor,
}

const itemMetaStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '13px',
  color: mutedColor,
}

const itemPriceStyle: React.CSSProperties = {
  fontSize: '15px',
  fontWeight: 600,
  color: textColor,
}

const summaryCardStyle: React.CSSProperties = {
  backgroundColor: '#F7F4F2',
  borderRadius: '8px',
  overflow: 'hidden',
  marginBottom: '24px',
}

const summaryLabelStyle: React.CSSProperties = {
  padding: '12px 16px',
  fontSize: '14px',
  color: mutedColor,
}

const summaryValueStyle: React.CSSProperties = {
  padding: '12px 16px',
  textAlign: 'right',
  fontSize: '14px',
  fontWeight: 500,
  color: textColor,
}

const discountLabelStyle: React.CSSProperties = {
  ...summaryLabelStyle,
  color: goldColor,
}

const discountValueStyle: React.CSSProperties = {
  ...summaryValueStyle,
  color: goldColor,
}

const totalRowStyle: React.CSSProperties = {
  borderTop: `2px solid ${brandColor}`,
}

const totalValueStyle: React.CSSProperties = {
  ...summaryValueStyle,
  fontSize: '18px',
  fontWeight: 700,
  color: brandColor,
}

const paymentInfoStyle: React.CSSProperties = {
  margin: '0 0 24px',
  fontSize: '14px',
  color: mutedColor,
}

const addressCardStyle: React.CSSProperties = {
  backgroundColor: '#F7F4F2',
  borderRadius: '8px',
  padding: '16px',
  marginBottom: '24px',
}

const addressLabelStyle: React.CSSProperties = {
  margin: '0 0 8px',
  fontSize: '12px',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: mutedColor,
}

const addressTextStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '14px',
  color: textColor,
}

const ctaWrapperStyle: React.CSSProperties = {
  textAlign: 'center',
}

const ctaButtonStyle: React.CSSProperties = {
  display: 'inline-block',
  backgroundColor: brandColor,
  color: white,
  textDecoration: 'none',
  padding: '16px 32px',
  borderRadius: '9999px',
  fontSize: '15px',
  fontWeight: 600,
  letterSpacing: '0.02em',
  textAlign: 'center',
}

const helpTextStyle: React.CSSProperties = {
  margin: '24px 0 0',
  fontSize: '13px',
  color: mutedColor,
  textAlign: 'center',
}

const linkStyle: React.CSSProperties = {
  color: brandColor,
  textDecoration: 'none',
}

const footerStyle: React.CSSProperties = {
  backgroundColor: '#F7F4F2',
  padding: '24px',
  textAlign: 'center',
  borderTop: `1px solid ${borderColor}`,
}

const footerBrandStyle: React.CSSProperties = {
  margin: '0 0 8px',
  fontSize: '13px',
  fontWeight: 500,
  color: textColor,
}

const footerTaglineStyle: React.CSSProperties = {
  margin: '0 0 16px',
  fontSize: '12px',
  color: mutedColor,
}

const socialLinksStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  gap: '16px',
  marginBottom: '16px',
}

const socialLinkStyle: React.CSSProperties = {
  color: mutedColor,
  textDecoration: 'none',
  fontSize: '12px',
}

const copyrightStyle: React.CSSProperties = {
  margin: '16px 0 0',
  fontSize: '11px',
  color: '#766B72',
}

const strings = {
  en: {
    dir: 'ltr' as const,
    title: 'Order Confirmation - LOLO FASHION',
    preheader: (n: string) => `Your LOLO FASHION order #${n} has been confirmed. Track your delivery here.`,
    tagline: 'Order Confirmed',
    greeting: (name: string) => `Hi ${name},`,
    thanks: "Thank you for your order! We've received your order and it's being prepared for shipment. You'll receive another notification when your order ships.",
    orderNumber: 'Order Number',
    placedOn: (d: string) => `Placed on ${d}`,
    item: 'Item',
    qty: 'Qty',
    price: 'Price',
    size: 'Size',
    color: 'Color',
    subtotal: 'Subtotal',
    discount: 'Discount',
    total: 'Total',
    payment: 'Payment',
    paymentValue: 'Cash on Delivery',
    shippingTo: 'Shipping To',
    track: 'Track Your Order',
    questions: 'Questions?',
    support: 'Contact our support team',
    taglineFooter: 'Premium Fashion — Cash on Delivery Across Egypt',
    rights: 'All rights reserved.',
  },
  ar: {
    dir: 'rtl' as const,
    title: 'تأكيد الطلب - LOLO FASHION',
    preheader: (n: string) => `تم تأكيد طلبك رقم ${n} من LOLO FASHION. تتبعي حالة التوصيل من هنا.`,
    tagline: 'تم تأكيد الطلب',
    greeting: (name: string) => `مرحبًا ${name}،`,
    thanks: 'شكرًا لطلبك! استلمنا طلبك وهو الآن قيد التجهيز للشحن. ستصلك رسالة أخرى عند شحن طلبك.',
    orderNumber: 'رقم الطلب',
    placedOn: (d: string) => `تم الطلب في ${d}`,
    item: 'المنتج',
    qty: 'الكمية',
    price: 'السعر',
    size: 'المقاس',
    color: 'اللون',
    subtotal: 'المجموع الفرعي',
    discount: 'الخصم',
    total: 'الإجمالي',
    payment: 'الدفع',
    paymentValue: 'الدفع عند الاستلام',
    shippingTo: 'الشحن إلى',
    track: 'تتبعي طلبك',
    questions: 'لديك استفسار؟',
    support: 'تواصلي مع فريق الدعم',
    taglineFooter: 'أزياء فاخرة — الدفع عند الاستلام في جميع أنحاء مصر',
    rights: 'جميع الحقوق محفوظة.',
  },
}

type Lang = keyof typeof strings

function EmailBody({
  lang,
  orderNumber,
  customerName,
  items,
  subtotal,
  discountAmount,
  total,
  city,
  createdAt,
  trackingUrl,
}: OrderConfirmationEmailProps & { lang: Lang }) {
  const s = strings[lang]
  const isAr = lang === 'ar'
  const dateStr = formatDate(createdAt)
  const align: React.CSSProperties['textAlign'] = isAr ? 'right' : 'left'
  const labelAlign = { ...summaryLabelStyle, textAlign: align }
  const valueAlign = { ...summaryValueStyle, textAlign: align }

  return (
    <div dir={s.dir} style={{ ...contentStyle, paddingTop: isAr ? 32 : 8 }}>
      <p style={greetingStyle}>{s.greeting(customerName)}</p>

      <p style={textStyle}>{s.thanks}</p>

      {/* Order Number Badge */}
      <div style={orderBadgeStyle}>
        <p style={badgeLabelStyle}>{s.orderNumber}</p>
        <p style={orderNumberStyle} dir="ltr">{orderNumber}</p>
        <p style={badgeDateStyle}>{s.placedOn(dateStr)}</p>
      </div>

      {/* Items Table */}
      <table style={itemsTableStyle} dir={s.dir}>
        <thead>
          <tr style={{ borderBottom: `2px solid ${brandColor}` }}>
            <th style={tableHeaderCellStyle}>{s.item}</th>
            <th style={tableCellCenterStyle}>{s.qty}</th>
            <th style={tableCellRightStyle}>{s.price}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={index} style={tableRowStyle}>
              <td style={tableCellStyle}>
                <p style={itemNameStyle}>{item.productName}</p>
                <p style={itemMetaStyle} dir="ltr">{s.size}: {item.size} • {s.color}: {item.color}</p>
              </td>
              <td style={tableCellCenter}>{item.quantity}</td>
              <td style={tableCellRight} dir="ltr">
                <p style={itemPriceStyle}>{formatPrice(item.totalPrice)}</p>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Order Summary */}
      <div style={summaryCardStyle}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }} dir={s.dir}>
          <tbody>
            <tr>
              <td style={labelAlign}>{s.subtotal}</td>
              <td style={valueAlign} dir="ltr">{formatPrice(subtotal)}</td>
            </tr>
            {discountAmount > 0 && (
              <tr>
                <td style={discountLabelStyle}>{s.discount}</td>
                <td style={discountValueStyle} dir="ltr">-{formatPrice(discountAmount)}</td>
              </tr>
            )}
            <tr style={totalRowStyle}>
              <td style={{ ...labelAlign, borderTop: `2px solid ${brandColor}` }}>{s.total}</td>
              <td style={totalValueStyle} dir="ltr">{formatPrice(total)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p style={paymentInfoStyle}>
        <strong>{s.payment}:</strong> {s.paymentValue}
      </p>

      {/* Shipping Address */}
      <div style={addressCardStyle}>
        <p style={addressLabelStyle}>{s.shippingTo}</p>
        <p style={addressTextStyle}>
          {customerName}<br />{city}
        </p>
      </div>

      {/* CTA Button */}
      <div style={ctaWrapperStyle}>
        <a href={trackingUrl} style={ctaButtonStyle}>
          {s.track}
        </a>
      </div>

      <p style={helpTextStyle}>
        {s.questions}{' '}
        <a href="mailto:lolofashion@gmail.com" style={linkStyle}>
          {s.support}
        </a>
      </p>
    </div>
  )
}

export function OrderConfirmationEmail(props: OrderConfirmationEmailProps) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Order Confirmation - LOLO FASHION</title>
      </head>
      <body style={{ margin: 0, padding: '40px 16px', backgroundColor: bgColor, ...baseStyles }}>
        {/* Preheader */}
        <div style={{ display: 'none', maxHeight: 0, overflow: 'hidden', fontSize: '1px', lineHeight: '1px', color: bgColor }}>
          {strings.ar.preheader(props.orderNumber)}
        </div>

        <div style={containerStyle}>
          {/* Header */}
          <div style={headerStyle}>
            <h1 style={logoStyle}>LOLO FASHION</h1>
            <p style={taglineStyle}>{strings.ar.tagline}</p>
          </div>

          {/* Content - Arabic */}
          <EmailBody lang="ar" {...props} />

          {/* Divider */}
          <div style={{ borderTop: `1px solid ${borderColor}`, margin: '0 24px' }} />

          {/* English version */}
          <div style={{ padding: '24px 24px 32px' }}>
            <EmailBody lang="en" {...props} />
          </div>

          {/* Footer */}
          <div style={footerStyle}>
            <p style={footerBrandStyle}>LOLO FASHION</p>
            <p style={footerTaglineStyle}>
              {strings.ar.taglineFooter}
            </p>
            <div style={socialLinksStyle}>
              <a href="https://www.instagram.com/lolo_fashion.eg/" style={socialLinkStyle}>Instagram</a>
              <a href="https://www.facebook.com/people/Lolo-fashion/100076376313096/" style={socialLinkStyle}>Facebook</a>
              <a href="https://www.tiktok.com/@lolofashion2467" style={socialLinkStyle}>TikTok</a>
            </div>
            <p style={copyrightStyle}>
              © {new Date().getFullYear()} LOLO FASHION. {strings.ar.rights}
            </p>
          </div>
        </div>
      </body>
    </html>
  )
}
