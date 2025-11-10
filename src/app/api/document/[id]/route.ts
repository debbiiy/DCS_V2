import { PrismaClient, Prisma } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

const prisma = new PrismaClient()

export const runtime = 'nodejs'

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const num = Number(id)
    if (Number.isNaN(num)) {
      return NextResponse.json({ error: 'Invalid id' }, { status: 400 })
    }

    const doc = await prisma.document.findUnique({ where: { id: num } })
    if (!doc) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    return NextResponse.json({
      ...doc,
      tujuan: (doc as any).tujuan ?? (doc as any).inputBox1 ?? '',
      referensi: (doc as any).referensi ?? (doc as any).inputBox2 ?? '',
      ruangLingkup: (doc as any).ruangLingkup ?? (doc as any).inputBox3 ?? '',
      definisi: (doc as any).definisi ?? (doc as any).inputBox4 ?? '',
      prosedur: (doc as any).prosedur ?? (doc as any).inputBox5 ?? '',
      dokumenTerkait: (doc as any).dokumenTerkait ?? (doc as any).inputBox6 ?? '',
    })
  } catch (e) {
    console.error('GET /document/[id] error', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params 
    const documentId = Number(id)
    if (Number.isNaN(documentId)) {
      return NextResponse.json({ error: 'Invalid id' }, { status: 400 })
    }

    const data = await req.formData()

    const retainFileRaw = String(data.get('retainFile') ?? '').toLowerCase()
    const retainFile = retainFileRaw === 'true'
    const file = data.get('file') as File | null
    let filePath: string | undefined

    if (!retainFile && file && typeof (file as any).arrayBuffer === 'function') {
      const bytes = await file.arrayBuffer()
      const buffer = Buffer.from(bytes)
      const safeDocNo = String(data.get('documentNo') || '').replace(/[^\w.-]+/g, '_')
      const fileName = `${safeDocNo}_${file.name}`
      const uploadDir = path.join(process.cwd(), 'public', 'uploads')
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })
      fs.writeFileSync(path.join(uploadDir, fileName), buffer)
      filePath = `/uploads/${fileName}`
    }

    const statusInput = String(data.get('status') ?? '').toUpperCase()
    const status = statusInput === 'SUBMIT' || statusInput === 'SUBMITTED' ? 'SUBMITTED' : 'DRAFT'

    const updatePayload: Prisma.DocumentUpdateInput = {
      isoType: (data.get('isoType') ?? null) as string | null,
      docType: String(data.get('docType') || ''),
      docName: String(data.get('docName') || ''),
      objective: String(data.get('objective') || ''),
      status,
      requestFrom: String(data.get('requestFrom') || ''),
      dept: String(data.get('dept') || ''),
      modifiedBy: (data.get('modifiedBy') ?? String(data.get('email') || '')) as string,
      modifiedDate: new Date(),
      inputBox1: (data.get('tujuan') ?? data.get('inputBox1') ?? null) as string | null,
      inputBox2: (data.get('referensi') ?? data.get('inputBox2') ?? null) as string | null,
      inputBox3: (data.get('ruangLingkup') ?? data.get('inputBox3') ?? null) as string | null,
      inputBox4: (data.get('definisi') ?? data.get('inputBox4') ?? null) as string | null,
      inputBox5: (data.get('prosedur') ?? data.get('inputBox5') ?? null) as string | null,
      inputBox6: (data.get('dokumenTerkait') ?? data.get('inputBox6') ?? null) as string | null,
    }

    const result = await prisma.document.update({
      where: { id: documentId },
      data: updatePayload,
    })

    return NextResponse.json(result)
  } catch (e) {
    console.error('PUT /document/[id] error', e)
    return NextResponse.json({ error: 'Gagal menyimpan dokumen' }, { status: 500 })
  }
}
