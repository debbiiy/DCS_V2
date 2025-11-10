import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib'
import fs from 'fs'
import path from 'path'

const prisma = new PrismaClient()

/** ================== SETTINGS ================== **/
const PAGE: [number, number] = [595.28, 841.89] // A4 portrait
const MARGIN = 50
const FONT_SIZE = 10
const LINE_H = FONT_SIZE * 1.4
const PAD_X = 6
const PAD_Y = 6

/** ================== HELPERS ================== **/
function formatDate(d?: Date | null) {
  if (!d) return '-'
  const t = new Date(d)
  return `${String(t.getDate()).padStart(2, '0')}-${String(t.getMonth() + 1).padStart(2, '0')}-${t.getFullYear()}`
}
function prosesLabel(role: 'user'|'review'|'appr1'|'appr2', doc: any) {
  switch (role) {
    case 'user': return 'Mengajukan Dokumen'
    case 'review': return doc.reviewedBy ? 'Reviewed' : ''
    case 'appr1' : return doc.approval1By ? 'Approved' : ''
    case 'appr2' : return doc.approval2By ? 'Approved' : ''
  }
}
async function embedImageIfExists(pdf: PDFDocument, names: string[]) {
  for (const n of names) {
    const p = path.join(process.cwd(), 'public', n)
    if (fs.existsSync(p)) {
      const b = fs.readFileSync(p)
      return n.toLowerCase().endsWith('.png') ? pdf.embedPng(b) : pdf.embedJpg(b)
    }
  }
  return null
}
function htmlToText(html?: string | null) {
  if (!html) return ''
  return html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*p\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g,' ').replace(/&amp;/g,'&')
    .replace(/&lt;/g,'<').replace(/&gt;/g,'>')
    .replace(/&quot;/g,'"').replace(/&#39;/g,"'")
    .split('\n').map(s => s.trim()).filter(Boolean).join('\n')
}
function wrapLines(text: string, maxWidth: number, font: any, size: number) {
  if (!text) return ['']
  const words = text.split(/\s+/)
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w
    if (font.widthOfTextAtSize(test, size) > maxWidth) {
      if (cur) lines.push(cur)
      cur = w
    } else cur = test
  }
  if (cur) lines.push(cur)
  return lines
}

/** ================== MAIN ================== **/
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const docId = Number(id)
  if (Number.isNaN(docId)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 })

  const doc: any = await prisma.document.findUnique({ where: { id: docId } })
  if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)

  let page = pdf.addPage(PAGE)
  const [PW, PH] = PAGE
  const CONTENT_W = PW - MARGIN * 2
  let y = PH - MARGIN
  const ensure = (need: number) => {
    if (y - need < 70) { page = pdf.addPage(PAGE); y = PH - MARGIN }
  }

  /** Header **/
  const logo = await embedImageIfExists(pdf, ['logo-samudera.png','logo.png','logo.jpg'])
  const lw = 110, lh = logo ? (logo.height / logo.width) * lw : 0
  if (logo) page.drawImage(logo, { x: MARGIN, y: y - lh, width: lw, height: lh })
  const leftX = MARGIN + (logo ? lw + 15 : 0)
  page.drawText('PT Perusahaan Pelayanan Nusantara Panurjwan', { x: leftX, y: y - 15, size: 10, font })
  page.drawText(doc.docName || 'Nama Dokumen', { x: leftX, y: y - 30, size: 12, font: bold })
  const meta = [
    `No. Dokumen: ${doc.documentNo || '-'}`,
    `Tgl Berlaku: 01 Januari 2024`,
    `Rev. Berikutnya: 01 Januari 2027`,
  ]
  let my = y - 10
  for (const m of meta) {
    const w = font.widthOfTextAtSize(m, 9)
    page.drawText(m, { x: PW - MARGIN - w, y: my, size: 9, font }); my -= 14
  }
  y -= Math.max(lh, 42) + 18
  const title = 'LEMBAR PENGESAHAN'
  const tw = bold.widthOfTextAtSize(title, 14)
  page.drawText(title, { x: (PW - tw) / 2, y, size: 14, font: bold })
  y -= 20
  page.drawLine({ start: {x:MARGIN,y}, end:{x:PW-MARGIN,y}, thickness: .6, color: rgb(.8,.8,.8) })
  y -= 16

  /** Data rows **/
  const rows = [
    { nama: doc.requestFrom || 'User', jab: '', stamp: false, tgl: formatDate(doc.createdAt),  prs: prosesLabel('user', doc) },
    { nama: doc.reviewedBy || '-',     jab: '', stamp: !!doc.reviewedBy,  tgl: formatDate(doc.reviewedDate), prs: prosesLabel('review', doc) },
    { nama: doc.approval1By || '-',    jab: '', stamp: !!doc.approval1By, tgl: formatDate(doc.approval1Date), prs: prosesLabel('appr1', doc) },
    { nama: doc.approval2By || '-',    jab: '', stamp: !!doc.approval2By, tgl: formatDate(doc.approval2Date), prs: prosesLabel('appr2', doc) },
  ]

  const headers = ['NAMA','JABATAN','TANDA TANGAN / STATUS','TANGGAL','PROSES']
  const baseColWidth = [110,80,130,80,140] // fleksibel, lebih lega di kolom status & proses
  const colWScale = CONTENT_W / baseColWidth.reduce((a,b)=>a+b,0)
  const colW = baseColWidth.map(w=>w*colWScale)
  const approvedImg = await embedImageIfExists(pdf, ['approved.png','approved.jpg'])

  const drawRow = (cells: Array<{ text?: string; stamp?: boolean }>, boldHeader = false) => {
    const wraps = cells.map((c,i) => wrapLines(c.text ?? '', colW[i] - PAD_X*2, font, FONT_SIZE))
    const maxLines = Math.max(1, ...wraps.map(w => w.length))
    let rowH = maxLines * LINE_H + PAD_Y*2

    // kalau ada stempel, tambah tinggi agar muat proporsional
    if (cells.some(c => c.stamp)) rowH = Math.max(rowH, 60)
    ensure(rowH)

    let x = MARGIN
    for (let i=0;i<cells.length;i++) {
      // box
      page.drawRectangle({ x, y: y - rowH, width: colW[i], height: rowH, borderWidth: 1, borderColor: rgb(.78,.78,.78) })
      const c = cells[i]
      if (c.stamp && approvedImg) {
        const scale = Math.min(colW[i] / approvedImg.width, rowH / approvedImg.height) * 0.85
        const w = approvedImg.width * scale
        const h = approvedImg.height * scale
        const cx = x + (colW[i]-w)/2
        const cy = y - (rowH-h)/2 - h
        page.drawImage(approvedImg, { x: cx, y: cy, width: w, height: h })
      } else if (c.stamp) {
        const t = 'APPROVED'
        const tw = bold.widthOfTextAtSize(t, 14)
        page.drawText(t, { x: x+(colW[i]-tw)/2, y: y - rowH/2 - 6, size: 14, font: bold, color: rgb(0.85,0.1,0.1), rotate: degrees(-12) })
      } else {
        const fnt = boldHeader ? bold : font
        let ty = y - PAD_Y - FONT_SIZE
        for (const ln of wraps[i]) {
          page.drawText(ln, { x: x + PAD_X, y: ty, size: FONT_SIZE, font: fnt })
          ty -= LINE_H
        }
      }
      x += colW[i]
    }
    y -= rowH
  }

  // header row
  drawRow(headers.map(t=>({ text:t })), true)
  // data
  for (const r of rows) {
    drawRow([
      { text: r.nama },
      { text: r.jab },
      { stamp: r.stamp },
      { text: r.tgl },
      { text: r.prs },
    ])
  }

  y -= 14

  /** Body sections **/
  const sections = [
    { title: '1. Tujuan',        content: htmlToText(doc.inputBox1) },
    { title: '2. Referensi',     content: htmlToText(doc.inputBox2) },
    { title: '3. Ruang Lingkup', content: htmlToText(doc.inputBox3) },
    { title: '4. Definisi',      content: htmlToText(doc.inputBox4) },
    { title: '5. Prosedur',      content: htmlToText(doc.inputBox5) },
    { title: '6. Dokumen Terkait', content: htmlToText(doc.inputBox6) },
  ]
  for (const sec of sections) {
    if (!sec.content) continue
    ensure(18 + LINE_H*2)
    page.drawText(sec.title, { x: MARGIN, y, size: 11, font: bold }); y -= 12
    const lines = wrapLines(sec.content, CONTENT_W, font, FONT_SIZE)
    for (const ln of lines) { ensure(LINE_H); page.drawText(ln, { x:MARGIN, y, size: FONT_SIZE, font }); y -= LINE_H }
    y -= 6
  }

  /** Footer **/
  ensure(40)
  page.drawLine({ start:{x:MARGIN, y:40}, end:{x:PW-MARGIN, y:40}, thickness:.6, color: rgb(.8,.8,.8) })
  page.drawText('© 2025 PT Perusahaan Pelayanan Nusantara Panurjwan. All rights reserved.',
    { x:MARGIN, y:26, size:8, font, color: rgb(.4,.4,.4) })

  /** Return **/
  const pdfBytes = await pdf.save()
  return new NextResponse(pdfBytes, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="Lembar_Pengesahan_${doc.documentNo || 'document'}.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}
