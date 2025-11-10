'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Navbar from '../../../components/Navbar'
import Sidebar from '../../../components/Sidebar'
import Footer from '../../../components/Footer'
import MainLayout from '../../../components/MainLayout'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import BulletList from '@tiptap/extension-bullet-list'
import OrderedList from '@tiptap/extension-ordered-list'
import ListItem from '@tiptap/extension-list-item'
import { Bold, Italic, Underline as UnderlineIcon, List, ListOrdered } from 'lucide-react'

type StatusType = 'draft' | 'submit'

function SectionCard({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="rounded-2xl bg-white/90 shadow-sm ring-1 ring-gray-200 p-6 md:p-8">
      <div className="mb-6">
        <h2 className="text-lg md:text-xl font-semibold text-gray-900">{title}</h2>
        {subtitle ? <p className="text-sm text-gray-500 mt-1">{subtitle}</p> : null}
      </div>
      {children}
    </div>
  )
}

function FormRow({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-12 items-start gap-3 md:gap-4 py-3">
      <div className="col-span-12 sm:col-span-4 md:col-span-3">
        <label className="inline-flex items-center gap-1 text-[13px] font-semibold text-gray-800">
          <span>{label}</span>
          {required && <span className="text-red-500">*</span>}
        </label>
      </div>
      <div className="col-span-12 sm:col-span-8 md:col-span-9">
        <div className="max-w-xl">{children}</div>
      </div>
    </div>
  )
}

const baseInput =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-4 focus:ring-gray-100 focus:border-gray-400 transition'
const baseInputDisabled =
  'w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 shadow-sm cursor-not-allowed'

const ClickFocus: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    className="rounded-lg"
    onClick={(e) => {
      const el = e.currentTarget.querySelector('input,select,textarea') as
        | HTMLInputElement
        | HTMLSelectElement
        | HTMLTextAreaElement
        | null
      el?.focus()
    }}
  >
    {children}
  </div>
)

function ReadonlyBadge({ children }: { children: React.ReactNode }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-800 shadow-sm">
      {children}
    </div>
  )
}

function RichText({
  value,
  onChange,
  minHeight = 120,
  readOnly = false,
}: {
  value: string
  onChange: (html: string) => void
  minHeight?: number
  readOnly?: boolean
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ bulletList: false, orderedList: false, listItem: false }),
      BulletList,
      OrderedList,
      ListItem,
      Underline,
    ],
    content: value || '',
    onUpdate({ editor }) {
      if (!readOnly) onChange(editor.getHTML())
    },
  })

  useEffect(() => {
    if (!editor) return
    const incoming = value || ''
    const current = editor.getHTML()
    if (incoming !== current) editor.commands.setContent(incoming, { emitUpdate: false })
  }, [value, editor])

  useEffect(() => {
    if (editor) editor.setEditable(!readOnly)
  }, [readOnly, editor])

  if (!editor) return null

  const setNormal = () => {
    const chain = editor.chain().focus().unsetAllMarks()
    if (editor.isActive('bulletList')) chain.toggleBulletList()
    if (editor.isActive('orderedList')) chain.toggleOrderedList()
    chain.clearNodes().setParagraph().run()
  }

  const isNormal =
    editor.isActive('paragraph') &&
    !editor.isActive('bold') &&
    !editor.isActive('italic') &&
    !editor.isActive('underline') &&
    !editor.isActive('bulletList') &&
    !editor.isActive('orderedList') &&
    !editor.isActive('heading') &&
    !editor.isActive('blockquote') &&
    !editor.isActive('codeBlock')

  const Btn = ({
    active,
    onClick,
    title,
    children,
  }: {
    active?: boolean
    onClick: () => void
    title: string
    children: React.ReactNode
  }) => (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={[
        'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs',
        'border transition shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-200',
        active ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50',
      ].join(' ')}
    >
      {children}
    </button>
  )

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      {!readOnly && (
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 border-b bg-gray-50/70 overflow-x-auto whitespace-nowrap">
          <Btn title="Normal (clear formatting)" active={isNormal} onClick={setNormal}>
            <span className="text-[11px]">Normal</span>
          </Btn>
          <span className="text-gray-300">|</span>
          <Btn title="Bold (⌘/Ctrl+B)" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
            <Bold className="h-3.5 w-3.5" />
            <span className="font-medium">Bold</span>
          </Btn>
          <Btn title="Italic (⌘/Ctrl+I)" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
            <Italic className="h-3.5 w-3.5" />
            <span className="font-medium">Italic</span>
          </Btn>
          <Btn title="Underline" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
            <UnderlineIcon className="h-3.5 w-3.5" />
            <span className="font-medium">Underline</span>
          </Btn>
          <span className="text-gray-300">|</span>
          <Btn title="Bullet List" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
            <List className="h-3.5 w-3.5" />
            <span className="font-medium">• List</span>
          </Btn>
          <Btn title="Numbered List" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
            <ListOrdered className="h-3.5 w-3.5" />
            <span className="font-medium">1. List</span>
          </Btn>
        </div>
      )}

      <div
        className={`cursor-text ${readOnly ? 'bg-gray-50' : ''}`}
        onClick={() => !readOnly && editor.chain().focus().run()}
        role="textbox"
        tabIndex={0}
      >
        <EditorContent
          editor={editor}
          className="max-w-none px-3 py-2 text-gray-800 focus:outline-none tiptap"
          style={{ minHeight }}
        />
      </div>
    </div>
  )
}

export default function NewDocumentPage() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [isOpen, setIsOpen] = useState(false)

  const [docNumber, setDocNumber] = useState('')
  const [docId, setDocId] = useState<number | null>(null)
  const [userInfo, setUserInfo] = useState({ username: '', dept: '', email: '' })
  const [loading, setLoading] = useState<'idle' | 'saving' | 'submitting'>('idle')
  const [error, setError] = useState<string>('')

  const [readOnly, setReadOnly] = useState(false)

  const [form, setForm] = useState({
    isoType: '',
    docType: '',
    title: '',
    tujuan: '',
    referensi: '',
    ruangLingkup: '',
    definisi: '',
    prosedur: '',
    dokumenTerkait: '',
  })

  useEffect(() => {
    const username = localStorage.getItem('username') || ''
    const dept = localStorage.getItem('dept') || ''
    const email = localStorage.getItem('email') || ''
    setUserInfo({ username, dept, email })

    const idParam = searchParams.get('id')
    const modeParam = searchParams.get('mode') // 'view' => preview only
    if (modeParam === 'view') setReadOnly(true)

    if (idParam) {
      const idNum = Number(idParam)
      if (!Number.isNaN(idNum)) {
        setDocId(idNum)
        fetchExisting(idNum, modeParam)
        return
      }
    }
    generateDocNumber()
  }, [])

  const fetchExisting = async (id: number, modeParam?: string | null) => {
    try {
      const res = await fetch(`/api/document/${id}`)
      if (!res.ok) throw new Error('Gagal memuat dokumen')
      const d = await res.json()

      setForm({
        isoType: d.isoType || '',
        docType: d.docType || '',
        title: d.docName || '',
        tujuan: d.tujuan || d.inputBox1 || '',
        referensi: d.referensi || d.inputBox2 || '',
        ruangLingkup: d.ruangLingkup || d.inputBox3 || '',
        definisi: d.definisi || d.inputBox4 || '',
        prosedur: d.prosedur || d.inputBox5 || '',
        dokumenTerkait: d.dokumenTerkait || d.inputBox6 || '',
      })
      setDocNumber(d.documentNo || '')

      // SUBMITTED => read-only (kecuali dipaksa mode=edit)
      if (!modeParam && String(d.status).toUpperCase() === 'SUBMITTED') {
        setReadOnly(true)
      }
    } catch (e: any) {
      setError(e?.message || 'Tidak bisa memuat dokumen')
    }
  }

  const generateDocNumber = async () => {
    try {
      const res = await fetch('/api/document/all')
      const allDocs = await res.json()
      const now = new Date()
      const year = now.getFullYear().toString().slice(-2)
      const month = (now.getMonth() + 1).toString().padStart(2, '0')
      const prefix = `DOC${year}${month}`
      const counter = (allDocs.filter((d: any) => d.documentNo?.startsWith(prefix)).length + 1)
        .toString()
        .padStart(5, '0')
      setDocNumber(`${prefix}${counter}`)
    } catch {
      console.error('Failed to generate doc number')
    }
  }

  const requiredFilled = useMemo(() => {
    const req = [
      form.isoType,
      form.docType,
      form.title,
      form.tujuan,
      form.referensi,
      form.ruangLingkup,
      form.definisi,
      form.prosedur,
      form.dokumenTerkait,
    ]
    return req.every((v) => v && v.trim() !== '')
  }, [form])

  async function createDocument(status: StatusType) {
    const fd = new FormData()
    fd.append('isoType', form.isoType)
    fd.append('docType', form.docType)
    fd.append('docName', form.title)
    fd.append('objective', '')
    fd.append('tujuan', form.tujuan)
    fd.append('referensi', form.referensi)
    fd.append('ruangLingkup', form.ruangLingkup)
    fd.append('definisi', form.definisi)
    fd.append('prosedur', form.prosedur)
    fd.append('dokumenTerkait', form.dokumenTerkait)
    fd.append('requestFrom', userInfo.username)
    fd.append('dept', userInfo.dept)
    fd.append('email', userInfo.email)
    fd.append('status', status)
    fd.append('createdBy', userInfo.email)
    fd.append('documentNo', docNumber)

    const res = await fetch('/api/document', { method: 'POST', body: fd })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.error || 'Gagal menyimpan dokumen')
    }
  }

  async function updateDocument(status: StatusType) {
    if (!docId) return
    const fd = new FormData()
    fd.append('isoType', form.isoType)
    fd.append('docType', form.docType)
    fd.append('docName', form.title)
    fd.append('objective', '')
    fd.append('tujuan', form.tujuan)
    fd.append('referensi', form.referensi)
    fd.append('ruangLingkup', form.ruangLingkup)
    fd.append('definisi', form.definisi)
    fd.append('prosedur', form.prosedur)
    fd.append('dokumenTerkait', form.dokumenTerkait)
    fd.append('requestFrom', userInfo.username)
    fd.append('dept', userInfo.dept)
    fd.append('modifiedBy', userInfo.email)
    fd.append('modifiedDate', new Date().toISOString())
    fd.append('status', status)
    fd.append('documentNo', docNumber)
    fd.append('retainFile', 'true')

    const res = await fetch(`/api/document/${docId}`, { method: 'PUT', body: fd })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.error || 'Gagal menyimpan dokumen')
    }
  }

  const handleSubmit = async (status: StatusType) => {
    setError('')
    if (status === 'submit' && !requiredFilled) {
      setError('Lengkapi semua field sebelum submit.')
      return
    }
    setLoading(status === 'submit' ? 'submitting' : 'saving')

    try {
      if (docId) {
        await updateDocument(status)
      } else {
        await createDocument(status)
      }
      alert(status === 'submit' ? 'Dokumen berhasil disubmit' : 'Disimpan sebagai draft')
      router.push('/dashboard/user')
    } catch (e: any) {
      setError(e?.message || 'Terjadi kesalahan saat menyimpan')
    } finally {
      setLoading('idle')
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 to-white">
      <Navbar isOpen={isOpen} setIsOpen={setIsOpen} />
      <Sidebar isOpen={isOpen} setIsOpen={setIsOpen} />
      <div className="flex-1 flex flex-col">
        <MainLayout isOpen={isOpen}>
          <div className="sticky top-0 z-10 -mx-4 md:mx-0 mb-4 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-b border-gray-200">
            <div className="px-4 md:px-0 max-w-6xl mx-auto flex items-center justify-between h-12">
              <div className="text-sm bg-blue-600 text-white font-bold px-3 py-1 rounded-md">
                <span>Pengajuan Dokumen</span>
                {docNumber && <span className="ml-2">• No: {docNumber}</span>}
                {docId && !readOnly && <span className="ml-2">(Edit)</span>}
                {docId && readOnly && <span className="ml-2">(Preview)</span>}
              </div>
              <div className="hidden sm:flex items-center gap-3 text-xs text-gray-500">
                <span>{userInfo.username || '-'}</span>
                <span className="text-gray-300">/</span>
                <span>{userInfo.dept || '-'}</span>
              </div>
            </div>
          </div>

          <div className="space-y-6 md:space-y-8">
            <SectionCard title="Detail Dokumen" subtitle="Lengkapi informasi dasar sebelum mengisi isi dokumen.">
              <div className="divide-y divide-gray-100">
                <FormRow label="No. Document">
                  <ReadonlyBadge>{docNumber || '-'}</ReadonlyBadge>
                </FormRow>

                <FormRow label="ISO Type" required>
                  <ClickFocus>
                    <select
                      disabled={readOnly}
                      value={form.isoType}
                      onChange={(e) => setForm({ ...form, isoType: e.target.value })}
                      className={`${readOnly ? baseInputDisabled : baseInput} ${form.isoType ? 'text-gray-900' : 'text-gray-400'}`}
                    >
                      <option value="">Pilih tipe ISO…</option>
                      <option>HALAL</option>
                      <option>9001:2015 (Quality)</option>
                      <option>14001:2015 (Environment)</option>
                      <option>45001:2015 (OH&S)</option>
                      <option>37001:2015 (Anti-Bribery)</option>
                    </select>
                  </ClickFocus>
                </FormRow>

                <FormRow label="Request From">
                  <ReadonlyBadge>{userInfo.username || '-'}</ReadonlyBadge>
                </FormRow>

                <FormRow label="Dept.">
                  <ReadonlyBadge>{userInfo.dept || '-'}</ReadonlyBadge>
                </FormRow>

                <FormRow label="Doc. Type" required>
                  <ClickFocus>
                    <select
                      disabled={readOnly}
                      value={form.docType}
                      onChange={(e) => setForm({ ...form, docType: e.target.value })}
                      className={`${readOnly ? baseInputDisabled : baseInput} ${form.docType ? 'text-gray-900' : 'text-gray-400'}`}
                    >
                      <option value="">Pilih jenis dokumen…</option>
                      <option>SOP</option>
                      <option>Instruksi Kerja</option>
                      <option>Formulir</option>
                      <option>Laporan</option>
                    </select>
                  </ClickFocus>
                </FormRow>

                <FormRow label="Doc. Name / Title" required>
                  <ClickFocus>
                    <input
                      disabled={readOnly}
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      className={`${readOnly ? baseInputDisabled : baseInput} ${form.docType ? 'text-gray-900' : 'text-gray-400'}`}
                      placeholder="Contoh: Prosedur Pengajuan Cuti Karyawan"
                    />
                  </ClickFocus>
                </FormRow>
              </div>
            </SectionCard>

            <SectionCard title="Konten Dokumen" subtitle="Gunakan editor di bawah untuk menulis konten. Simpan draft secara berkala">
              <div className="space-y-6">
                <FormRow label="Tujuan" required>
                  <RichText readOnly={readOnly} value={form.tujuan} onChange={(v) => setForm((s) => ({ ...s, tujuan: v }))} />
                </FormRow>

                <FormRow label="Ruang Lingkup" required>
                  <RichText readOnly={readOnly} value={form.ruangLingkup} onChange={(v) => setForm((s) => ({ ...s, ruangLingkup: v }))} />
                </FormRow>

                <FormRow label="Referensi" required>
                  <RichText readOnly={readOnly} value={form.referensi} onChange={(v) => setForm((s) => ({ ...s, referensi: v }))} />
                </FormRow>

                <FormRow label="Definisi" required>
                  <RichText readOnly={readOnly} value={form.definisi} onChange={(v) => setForm((s) => ({ ...s, definisi: v }))} />
                </FormRow>

                <FormRow label="Prosedur" required>
                  <RichText readOnly={readOnly} value={form.prosedur} onChange={(v) => setForm((s) => ({ ...s, prosedur: v }))} />
                </FormRow>

                <FormRow label="Dokumen Terkait" required>
                  <RichText readOnly={readOnly} value={form.dokumenTerkait} onChange={(v) => setForm((s) => ({ ...s, dokumenTerkait: v }))} />
                </FormRow>
              </div>
            </SectionCard>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 text-red-700 px-4 py-3 shadow-sm">
              {error}
            </div>
          )}

          <div className="sticky bottom-0 mt-8 -mx-4 md:mx-0 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-t border-gray-200">
            <div className="max-w-6xl mx-auto px-4 md:px-0 py-3 flex items-center justify-end gap-2">
              <button
                onClick={() => router.push('/dashboard/user/pengajuan')}
                className="px-4 py-2 rounded-lg text-gray-700 bg-gray-100 hover:bg-gray-200 shadow-sm ring-1 ring-gray-200 transition"
              >
                {readOnly ? 'Back' : 'Cancel'}
              </button>

              {!readOnly && (
                <>
                  <button
                    onClick={() => handleSubmit('draft')}
                    disabled={loading !== 'idle'}
                    className="px-4 py-2 rounded-lg bg-white text-gray-900 ring-1 ring-gray-300 hover:bg-gray-50 shadow-sm disabled:opacity-60 transition"
                  >
                    {loading === 'saving' ? 'Saving…' : 'Save Draft'}
                  </button>
                  <button
                    onClick={() => handleSubmit('submit')}
                    disabled={loading !== 'idle' || !requiredFilled}
                    className="px-4 py-2 rounded-lg bg-[#e11d48] text-white shadow-sm hover:bg-[#be123c] disabled:opacity-60 transition"
                    title={!requiredFilled ? 'Lengkapi semua field' : undefined}
                  >
                    {loading === 'submitting' ? 'Submitting…' : 'Submit'}
                  </button>
                </>
              )}
            </div>
          </div>
        </MainLayout>
        <Footer />
      </div>
    </div>
  )
}
