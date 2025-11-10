import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const result = await prisma.document.groupBy({
      by: ['docType'],
      where: {
        createdBy: email,
  
      },
      _count: { docType: true },
    })

    const normalized = result.map((r) => ({
      docType: (r.docType ?? '').trim(),
      _count: { docType: r._count.docType },
    }))

    return NextResponse.json(normalized)
  } catch (e) {
    console.error('summary-user-count error', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
