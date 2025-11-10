import { PrismaClient } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { sendEmail } from '@/lib/mailers'
import { getAdminEmails } from '@/lib/getMails'

const prisma = new PrismaClient()

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const documentId = parseInt(params.id)
    const body = await req.json()
    const approverUsername = String(body.approverUsername || '').trim()
    const forceLevel = String(body.forceLevel || '1').trim()

    if (!approverUsername) {
      return NextResponse.json({ error: 'Missing approverUsername' }, { status: 400 })
    }

    const doc = await prisma.document.findUnique({ where: { id: documentId } })
    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 })
    }

    let updatedDoc

    if (forceLevel === '1') {
      // hanya boleh approve1 kalau belum pernah
      if (doc.approval1By && doc.approval1By !== approverUsername) {
        return NextResponse.json({ error: 'Already approved by another user (level 1)' }, { status: 403 })
      }

      updatedDoc = await prisma.document.update({
        where: { id: documentId },
        data: {
          approval1By: approverUsername,
          approval1Date: new Date(),
          modifiedBy: approverUsername,
          modifiedDate: new Date(),
          status: 'APPROVED_1',
        },
      })
    }

    else if (forceLevel === '2') {
      // hanya boleh approve2 kalau approve1 sudah ada
      if (!doc.approval1By) {
        return NextResponse.json({ error: 'Approval 1 is required before Approval 2' }, { status: 400 })
      }

      if (doc.approval2By && doc.approval2By !== approverUsername) {
        return NextResponse.json({ error: 'Already approved by another user (level 2)' }, { status: 403 })
      }

      updatedDoc = await prisma.document.update({
        where: { id: documentId },
        data: {
          approval2By: approverUsername,
          approval2Date: new Date(),
          modifiedBy: approverUsername,
          modifiedDate: new Date(),
          status: 'APPROVED_2',
        },
      })
    }

    // kirim notifikasi email ke admin
    try {
      const adminEmails = await getAdminEmails()
      await sendEmail(
        adminEmails.join(', '),
        `Document Approved (${forceLevel})`,
        `<p>Document <strong>${doc.docName}</strong> has been approved (Level ${forceLevel}) by ${approverUsername}.</p>`
      )
    } catch (e) {
      console.error('Email send error:', e)
    }

    return NextResponse.json(updatedDoc)
  } catch (error) {
    console.error('Error in approve PUT:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
