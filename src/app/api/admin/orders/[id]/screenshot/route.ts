import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// Streams the stored payment screenshot (saved as a data URL) so the admin
// can view it — browsers block top-level navigation to data: URLs.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const order = await prisma.order.findUnique({
      where: { id },
      select: { paymentScreenshot: true },
    })

    const dataUrl = order?.paymentScreenshot
    const match = dataUrl?.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/)
    if (!match) {
      return NextResponse.json({ error: 'Screenshot not found' }, { status: 404 })
    }

    const [, mime, base64] = match
    const buffer = Buffer.from(base64, 'base64')

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': mime,
        'Content-Length': String(buffer.length),
        'Cache-Control': 'private, max-age=300',
      },
    })
  } catch (error) {
    console.error('Error serving screenshot:', error)
    return NextResponse.json({ error: 'Failed to load screenshot' }, { status: 500 })
  }
}
