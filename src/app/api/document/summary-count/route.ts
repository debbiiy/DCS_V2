import { PrismaClient } from '@prisma/client'
import { NextResponse } from 'next/server'

const prisma = new PrismaClient()

export async function GET() {
  try {
    const result = await prisma.document.groupBy({
      by: ['docType'],
      where: {
        NOT: {
          status: { equals: 'DRAFT', mode: 'insensitive' }, 
        },
      },
      _count: { docType: true },
    })

    const payload = result.map(r => ({
      docType: (r.docType ?? '').trim(),
      _count: { docType: r._count.docType },
    }))

    return new NextResponse(JSON.stringify(payload), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('summary-count error:', error)
    return new NextResponse(JSON.stringify({ error: 'Internal Server Error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  } finally {
    await prisma.$disconnect()
  }
}
