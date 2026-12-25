// ─── SITE CONFIG — EDIT ME ──────────────────────────────────────────────
// Put your real links and contact info here. Everything (footer, contact
// page, WhatsApp button) reads from this one file — no code changes needed.

export const siteConfig = {
  // Social profile URLs
  instagram: 'https://www.instagram.com/lolo_fashion.eg/',
  facebook:
    'https://www.facebook.com/people/Lolo-fashion/100076376313096/?rdid=i8r045tQTuNamAJU&share_url=https%253A%252F%252Fwww.facebook.com%252Fshare%252F16iCi1vvNj%252F',
  tiktok: 'https://www.tiktok.com/@lolofashion2467?_r=1&_t=ZS-9AT9BFfQPlk',

  // Contact info shown on the contact page
  phone: '01016055572',
  email: 'lolofashion@gmail.com',
  address: {
    en: 'Cairo, Egypt',
    ar: 'القاهرة، مصر',
  },

  // WhatsApp number in international format WITHOUT "+" (e.g. Egypt: 2010xxxxxxxx).
  // Used by the floating chat button and the contact form.
  whatsapp: '201016055572',
  whatsappUrl: 'https://wa.me/201016055572',

  // Physical store location — Google Maps place link + embed coordinates.
  mapsUrl:
    'https://www.google.com/maps/place/LoLo+Fashion/@30.0942235,31.3006703,17z/data=!4m14!1m7!3m6!1s0x14583f445b5e313f:0x4db71375469c1ef4!2sLoLo+Fashion!8m2!3d30.0942189!4d31.3032452!16s%2Fg%2F11x_6r9dwh!3m5!1s0x14583f445b5e313f:0x4db71375469c1ef4!8m2!3d30.0942189!4d31.3032452!16s%2Fg%2F11x_6r9dwh?entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D',
  mapsEmbed:
    'https://maps.google.com/maps?q=30.0942189,31.3032452&z=16&output=embed',

  // Custom dress ordering — deposit & delivery configuration.
  ordering: {
    // Mandatory deposit (EGP) required to confirm every dress order.
    // Deducted from the product price — never an extra charge.
    deposit: 500,
    // Extra fee (EGP) for express delivery (3–5 days).
    expressFee: 350,
    // Vodafone Cash number the customer transfers the deposit to.
    paymentNumber: '01016055572',
    // InstaPay number the customer transfers the deposit to.
    instapayNumber: '01015040447',
  },
}
