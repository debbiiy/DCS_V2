import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

function baseOf(no: string) {
  return no.replace(/_rev\d+$/i, '')
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const baseNoParam = searchParams.get('baseNo')
    const baseId = searchParams.get('baseId')

    if (!baseNoParam && !baseId) {
      return NextResponse.json({ error: 'baseNo or baseId is required' }, { status: 400 })
    }

    let baseNo = baseNoParam ?? ''
    if (baseId) {
      const base = await prisma.document.findUnique({ where: { id: Number(baseId) } })
      if (!base) return NextResponse.json({ error: 'Base document not found' }, { status: 404 })
      baseNo = base.documentNo
    }
    baseNo = baseOf(baseNo)

    const siblings = await prisma.document.findMany({
      where: { documentNo: { startsWith: baseNo } },
      select: { documentNo: true },
    })

    const maxRev = siblings.reduce((m, s) => {
      const mth = s.documentNo.match(/_rev(\d+)$/i)
      const n = mth ? parseInt(mth[1], 10) : 0
      return Math.max(m, n)
    }, 0)

    const nextNo = `${baseNo}_rev${maxRev + 1}`
    return NextResponse.json({ nextNo })
  } catch (e) {
    console.error('next-revision error:', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}
