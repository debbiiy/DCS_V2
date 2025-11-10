import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const q = (searchParams.get('q') ?? '').trim()
    const limit = Number(searchParams.get('limit') ?? 10)

    const where: any = {
      status: { equals: 'SUBMITTED', mode: 'insensitive' },
    }
    if (q) {
      where.OR = [
        { documentNo: { contains: q, mode: 'insensitive' } },
        { docName: { contains: q, mode: 'insensitive' } },
      ]
    }

    const rows = await prisma.document.findMany({
      where,
      select: { id: true, documentNo: true, docType: true, docName: true },
      orderBy: { id: 'desc' },
      take: limit,
    })

    return NextResponse.json(rows)
  } catch (e) {
    console.error('document/search error:', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}
