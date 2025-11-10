'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation' 
import Navbar from '../../../components/Navbar'
import Sidebar from '../../../components/Sidebar'
import Footer from '../../../components/Footer'
import MainLayout from '../../../components/MainLayout'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import * as XLSX from 'xlsx'
import { RiFileExcelLine } from "react-icons/ri"

interface FormData {
  isoType: string
  docType: string
  title: string
  objective: string
  file: File | null
}

export default function PengajuanPage() {
  const router = useRouter()
  const searchParams = useSearchParams() 
  const [isOpen, setIsOpen] = useState(false)
  const [showForm, setShowForm] = useState(false) 
  const [docNumber, setDocNumber] = useState('')
  const [userInfo, setUserInfo] = useState({ username: '', dept: '', email: '' })
  const [form, setForm] = useState<FormData>({ isoType: '', docType: '', title: '', objective: '', file: null })
  const [documents, setDocuments] = useState<any[]>([])
  const [filteredDocuments, setFilteredDocuments] = useState<any[]>([])
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [existingFilePath, setExistingFilePath] = useState<string | null>(null)
  const [isReadOnly, setIsReadOnly] = useState(false)
  const [fromDate, setFromDate] = useState<Date | null>(null)
  const [toDate, setToDate] = useState<Date | null>(null)
  const [docTypeFilter, setDocTypeFilter] = useState('')
  const [titleFilter, setTitleFilter] = useState('')

  useEffect(() => {
    const username = localStorage.getItem('username') || ''
    const dept = localStorage.getItem('dept') || ''
    const email = localStorage.getItem('email') || ''
    setUserInfo({ username, dept, email })

    fetchDocuments(email)
    generateDocNumber()
  }, [])

  useEffect(() => {
    const t = searchParams.get('type')
    if (t) {
      setDocTypeFilter(t)
    }
  }, [searchParams])

  useEffect(() => {
    if (documents.length === 0) return
    if (docTypeFilter || fromDate || toDate || titleFilter) {
      handleSearch()
    }
  }, [documents, docTypeFilter])

  const fetchDocuments = async (email: string) => {
    try {
      const res = await fetch(`/api/document?email=${email}`)
      const data = await res.json()
      setDocuments(data)
      setFilteredDocuments(data)
    } catch (error) {
      console.error('Fetch error:', error)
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
      const counter = (allDocs.filter((d: any) => d.documentNo?.startsWith(prefix)).length + 1).toString().padStart(5, '0')
      setDocNumber(`${prefix}${counter}`)
    } catch (error) {
      console.error('Failed to generate doc number')
    }
  }

  const handleSearch = () => {
    let filtered = documents

    if (fromDate) {
      const from = new Date(fromDate)
      filtered = filtered.filter((doc) => new Date(doc.createdAt) >= from)
    }

    if (toDate) {
      const to = new Date(toDate)
      filtered = filtered.filter((doc) => new Date(doc.createdAt) <= to)
    }

    if (docTypeFilter) {
      filtered = filtered.filter((doc) => doc.docType === docTypeFilter)
    }

    if (titleFilter) {
      filtered = filtered.filter((doc) =>
        doc.docName.toLowerCase().includes(titleFilter.toLowerCase())
      )
    }
    setFilteredDocuments(filtered)
  }

  const handleReset = () => {
    setFromDate(null)
    setToDate(null)
    setDocTypeFilter('')
    setTitleFilter('')
    setFilteredDocuments(documents)
  }

  const exportToExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(filteredDocuments)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Documents')
    XLSX.writeFile(workbook, 'Approval-documents.xlsx')
  }

  const handleSubmit = async (status: 'draft' | 'submit') => {
    // belum digunakan
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar isOpen={isOpen} setIsOpen={setIsOpen} />
      <Sidebar isOpen={isOpen} setIsOpen={setIsOpen} />
      <div className="flex-1 flex flex-col">
        <MainLayout isOpen={isOpen}>
          <div className="bg-white shadow-md rounded-md p-6 relative overflow-x-auto">
            <div className="flex gap-4 items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-800">Document Entry Page</h2>
              <button
                onClick={() => router.push('/dashboard/user/new')}
                className="bg-yellow-400 hover:bg-yellow-500 text-white px-4 py-1 rounded text-sm shadow"
              >
                + New
              </button>
            </div>

            {/* Filter controls */}
            <div className="flex flex-wrap gap-2 mb-4">
              <DatePicker
                selected={fromDate}
                onChange={(date: Date | null) => setFromDate(date)}
                className="border border-gray-300 rounded-sm px-3 py-2 text-sm"
                placeholderText="FROM"
                dateFormat="dd/MM/yyyy"
              />
              <DatePicker
                selected={toDate}
                onChange={(date: Date | null) => setToDate(date)}
                className="border border-gray-300 rounded-sm px-3 py-2 text-sm"
                placeholderText="TO"
                dateFormat="dd/MM/yyyy"
              />
              <div className="relative w-48">
                <select
                  value={docTypeFilter}
                  onChange={(e) => setDocTypeFilter(e.target.value)}
                  className="w-full appearance-none border border-gray-300 bg-white text-gray-700 py-2 px-3 pr-8 rounded leading-tight"
                >
                  <option value=""></option>
                  <option value="SOP">SOP</option>
                  <option value="Instruksi Kerja">Instruksi Kerja</option>
                  <option value="Formulir">Formulir</option>
                  <option value="Laporan">Laporan</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-600">
                  <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                    <path d="M5.516 7.548l4.484 4.483 4.484-4.483L15.4 9l-5.4 5.4L4.6 9z" />
                  </svg>
                </div>
              </div>
              <input
                type="text"
                value={titleFilter}
                onChange={(e) => setTitleFilter(e.target.value)}
                className="border border-gray-300 px-3 py-2 rounded-sm text-sm"
                placeholder="NAME / TITLE"
              />
              <button onClick={handleSearch} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm">Search</button>
              <button onClick={handleReset} className="bg-gray-400 hover:bg-gray-500 text-white px-4 py-2 rounded text-sm">Reset</button>
              <button onClick={exportToExcel} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm"><RiFileExcelLine /></button>
            </div>

            {/* Table */}
            <table className="min-w-max w-full text-sm mt-4 border">
              <thead className="bg-gray-100">
                <tr className="text-sm text-gray-700">
                  <th colSpan={4} className="border border-gray-300 px-3 py-2"></th>
                  <th colSpan={2} className="border border-gray-300 px-3 py-2">Reviewed</th>
                  <th colSpan={2} className="border border-gray-300 px-3 py-2">1st Approval</th>
                  <th colSpan={2} className="border border-gray-300 px-3 py-2">2nd Approval</th>
                  <th colSpan={2} className="border border-gray-300 px-3 py-2">Latest Modified</th>
                  <th className="border border-gray-300 px-3 py-2">Action</th>
                </tr>
                <tr className="text-xs text-gray-600">
                  <th className="px-3 py-1 border border-gray-300">No</th>
                  <th className="px-3 py-1 border border-gray-300">Doc Number</th>
                  <th className="px-3 py-1 border border-gray-300">Type</th>
                  <th className="px-3 py-1 border border-gray-300">Name / Title</th>
                  <th className="px-3 py-1 border border-gray-300">By</th>
                  <th className="px-3 py-1 border border-gray-300">Date</th>
                  <th className="px-3 py-1 border border-gray-300">By</th>
                  <th className="px-3 py-1 border border-gray-300">Date</th>
                  <th className="px-3 py-1 border border-gray-300">By</th>
                  <th className="px-3 py-1 border border-gray-300">Date</th>
                  <th className="px-3 py-1 border border-gray-300">By</th>
                  <th className="px-3 py-1 border border-gray-300">Date</th>
                  <th className="px-3 py-1 border border-gray-300">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredDocuments.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="border border-gray-300 text-center text-gray-500 py-4">
                      No documents found
                    </td>
                  </tr>
                ) : (
                  filteredDocuments.map((doc: any, idx: number) => {
                    const status = String(doc?.status ?? '').toUpperCase()
                    const isEditable = status === 'DRAFT'

                    return (
                      <tr key={idx} className="text-gray-700">
                        <td className="border border-gray-300 px-2 py-1 text-center">{idx + 1}</td>
                        <td className="border border-gray-300 px-2 py-1">{doc.documentNo}</td>
                        <td className="border border-gray-300 px-2 py-1">{doc.docType}</td>
                        <td className="border border-gray-300 px-2 py-1">{doc.docName}</td>
                        <td className="border border-gray-300 px-2 py-1">{doc.reviewedBy || '-'}</td>
                        <td className="border border-gray-300 px-2 py-1">{doc.reviewedDate ? new Date(doc.reviewedDate).toLocaleDateString() : '-'}</td>
                        <td className="border border-gray-300 px-2 py-1">{doc.approval1By || '-'}</td>
                        <td className="border border-gray-300 px-2 py-1">{doc.approval1Date ? new Date(doc.approval1Date).toLocaleDateString() : '-'}</td>
                        <td className="border border-gray-300 px-2 py-1">{doc.approval2By || '-'}</td>
                        <td className="border border-gray-300 px-2 py-1">{doc.approval2Date ? new Date(doc.approval2Date).toLocaleDateString() : '-'}</td>
                        <td className="border border-gray-300 px-2 py-1">{doc.modifiedBy || '-'}</td>
                        <td className="border border-gray-300 px-2 py-1">{doc.modifiedDate ? new Date(doc.modifiedDate).toLocaleDateString() : '-'}</td>

                        {/* Action buttons */}
                        <td className="border border-gray-300 px-2 py-1">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() =>
                                router.push(
                                  isEditable
                                    ? `/dashboard/user/new?id=${doc.id}`
                                    : `/dashboard/user/new?id=${doc.id}&mode=view`
                                )
                              }
                              className={`inline-flex items-center justify-center h-8 px-3 rounded-md text-sm font-medium shadow-sm transition-colors ${
                                isEditable
                                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                                  : 'bg-gray-400 text-white cursor-not-allowed'
                              }`}
                            >
                              {isEditable ? 'Edit' : 'View'}
                            </button>

                            {doc.reviewedBy && (
                              <a
                                href={`/api/document/${doc.id}/pdf`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Lihat PDF"
                                className="inline-flex items-center justify-center h-8 px-3 rounded-md bg-red-500 text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-300 shadow-sm transition-colors"
                              >
                                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                                  <path d="M14 2H6a2 2 0 0 0-2 2v16c0 1.1.9 2 2 2h12a2 2 0 0 0 2-2V8z" />
                                  <path d="M14 2v6h6" />
                                </svg>
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </MainLayout>
        <Footer />
      </div>
    </div>
  )
}
