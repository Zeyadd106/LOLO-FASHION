import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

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
      include: { items: true },
    })

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    return NextResponse.json({
      id: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      phone: order.phone,
      secondaryPhone: order.secondaryPhone,
      email: order.email,
      address: order.address,
      city: order.city,
      apartment: order.apartment,
      notes: order.notes,
      paymentMethod: order.paymentMethod,
      status: order.status,
      deliveryMethod: order.deliveryMethod,
      expressFee: order.expressFee,
      depositAmount: order.depositAmount,
      depositStatus: order.depositStatus,
      transactionRef: order.transactionRef,
      hasScreenshot: Boolean(order.paymentScreenshot),
      depositReviewedAt: order.depositReviewedAt,
      subtotal: order.subtotal,
      voucherCode: order.voucherCode,
      discountAmount: order.discountAmount,
      total: order.total,
      items: order.items,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    })
  } catch (error) {
    console.error('Error fetching order:', error)
    return NextResponse.json({ error: 'Failed to fetch order' }, { status: 500 })
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { status, depositStatus } = body

    const { id } = await params
    const existing = await prisma.order.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const data: Record<string, unknown> = {}

    if (depositStatus !== undefined) {
      if (!['APPROVED', 'REJECTED'].includes(depositStatus)) {
        return NextResponse.json({ error: 'Invalid deposit status' }, { status: 400 })
      }
      if (existing.depositStatus === 'APPROVED') {
        return NextResponse.json({ error: 'Deposit already approved' }, { status: 409 })
      }
      data.depositStatus = depositStatus
      data.depositReviewedAt = new Date()
      // Approving the deposit confirms the order (unless already cancelled).
      if (depositStatus === 'APPROVED' && existing.status === 'NEW') {
        data.status = 'CONFIRMED'
      }
    }

    if (status !== undefined) {
      const validStatuses = ['NEW', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']
      if (!validStatuses.includes(status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
      }
      data.status = status
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
    }

    const order = await prisma.order.update({
      where: { id },
      data,
      include: { items: true },
    })

    return NextResponse.json({
      id: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      phone: order.phone,
      secondaryPhone: order.secondaryPhone,
      email: order.email,
      address: order.address,
      city: order.city,
      apartment: order.apartment,
      notes: order.notes,
      paymentMethod: order.paymentMethod,
      status: order.status,
      deliveryMethod: order.deliveryMethod,
      expressFee: order.expressFee,
      depositAmount: order.depositAmount,
      depositStatus: order.depositStatus,
      transactionRef: order.transactionRef,
      hasScreenshot: Boolean(order.paymentScreenshot),
      depositReviewedAt: order.depositReviewedAt,
      subtotal: order.subtotal,
      voucherCode: order.voucherCode,
      discountAmount: order.discountAmount,
      total: order.total,
      items: order.items,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    })
  } catch (error) {
    console.error('Error updating order:', error)
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 })
  }
}