import { PrismaClient } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { sendEmail } from '@/lib/mailers'
import { getApproverEmails, getAdminEmails } from '@/lib/getMails'

const prisma = new PrismaClient()

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const documentId = Number(id)
  if (Number.isNaN(documentId)) {
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 })
  }

  const body = await req.json()
  const reviewerUsername = String(body?.reviewerUsername ?? '').trim()
  if (!reviewerUsername) {
    return NextResponse.json({ error: 'Missing reviewerUsername' }, { status: 400 })
  }

  const doc = await prisma.document.findUnique({ where: { id: documentId } })
  if (!doc) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 })
  }
  if (doc.reviewedBy && doc.reviewedBy !== reviewerUsername) {
    return NextResponse.json({ error: 'Already reviewed by another user' }, { status: 403 })
  }
  if (!doc.reviewedBy) {
    const updated = await prisma.document.update({
      where: { id: documentId },
      data: {
        reviewedBy: reviewerUsername,
        reviewedDate: new Date(),
        modifiedBy: reviewerUsername,
        modifiedDate: new Date(),
      },
    })
    try {
      const approverEmails = await getApproverEmails()
      const adminEmails = await getAdminEmails()

      await sendEmail(
        approverEmails.join(', '),
        `Approval Needed: ${doc.docName}`,
        `<p>Dear Approver,</p>
         <p>The document <strong>${doc.docName}</strong> has been reviewed.</p>
         <p>Please proceed to approval at: <a href="${process.env.BASE_URL}/dashboard/approver">Approval Page</a></p>
         <p><small>This is an automated message from the system.</small></p>`
      )

      await sendEmail(
        adminEmails.join(', '),
        `Document Reviewed: ${doc.docName}`,
        `<p>Document <strong>${doc.docName}</strong> has been reviewed by ${reviewerUsername}.</p>`
      )
    } catch (err) {
      console.error('Error sending email notification:', err)
    }

    return NextResponse.json(updated)
  }
  return NextResponse.json(doc)
}
