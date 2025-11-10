import { PrismaClient } from '@prisma/client'
import { NextResponse } from 'next/server'

const prisma = new PrismaClient()

export async function GET() {
  try {
    const docs = await prisma.document.findMany({
      where: {
        OR: [
          { status: { equals: 'SUBMITTED', mode: 'insensitive' } },
          { status: { equals: 'APPROVED_1', mode: 'insensitive' } },
          { status: { equals: 'APPROVED_2', mode: 'insensitive' } },
        ],
      },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(docs)
  } catch (e) {
    console.error('only-submitted error:', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
