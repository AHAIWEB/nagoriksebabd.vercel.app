'use client'

import { useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import * as XLSX from 'xlsx'
import initSqlJs from 'sql.js'
import { unzipSync } from 'fflate'
import { ArrowDownToLine, FileText, Search, Share2, ShieldCheck, Upload, UserRound } from 'lucide-react'

type VoterRecord = {
  id: string
  name: string
  voterNo: string
  serialNo: string
  father: string
  mother: string
  address: string
  center: string
  pageNumber?: number
  source: 'sample' | 'file'
}
type PdfPage = { pageNumber: number; text: string }
type Seat = { name: string; voters: number; center: string }
type DatasetPreview = { columns: string[]; rows: string[][]; totalRows: number }
type FieldKey = 'name' | 'voterNo' | 'serialNo' | 'father' | 'mother' | 'address' | 'center'

const MAX_IMPORT_BYTES = 300 * 1024 * 1024
const MAX_ARCHIVE_BYTES = 300 * 1024 * 1024

const fieldAliases: Record<FieldKey, string[]> = {
  name: ['name', 'votername', 'full name', 'নাম', 'ভোটারের নাম'],
  voterNo: ['voterno', 'voter no', 'voter number', 'voterid', 'id', 'nid', 'ভোটার নং', 'ভোটার নম্বর', 'ভোটার আইডি', 'জাতীয় পরিচয়পত্র'],
  serialNo: ['serial', 'serialno', 'serial number', 'ক্রমিক', 'ক্রমিক নং', 'সিরিয়াল'],
  father: ['father', "father's name", 'fathers name', 'পিতার নাম', 'বাবার নাম'],
  mother: ['mother', "mother's name", 'mothers name', 'মাতার নাম'],
  address: ['address', 'ঠিকানা', 'গ্রাম', 'ওয়ার্ড'],
  center: ['center', 'polling center', 'polling station', 'কেন্দ্র', 'ভোটকেন্দ্র', 'কেন্দ্রের নাম'],
}

const samples: VoterRecord[] = Array.from({ length: 20 }, (_, index) => {
  const n = index + 1
  const number = String(n).padStart(3, '0')
  const givenNames = ['আলোরেখা', 'রায়হান', 'মেহের', 'সাব্বির', 'নাবিলা', 'তানভীর', 'সুমাইয়া', 'আরিফ', 'জুঁই', 'ইমরান', 'শারমিন', 'নাঈম', 'ফারহানা', 'রুবেল', 'তৃষা', 'সাকিব', 'মিতু', 'আশিক', 'নুসরাত', 'রাফি']
  return {
    id: `sample-${number}`, name: `ডেমো ${givenNames[index]}`, voterNo: `DEMO-${number}`, serialNo: `${n}`, father: `নমুনা পিতা ${number}`, mother: `নমুনা মাতা ${number}`,
    address: `মডেল ওয়ার্ড ${((n - 1) % 5) + 1}, ঢাকা`, center: `নমুনা ভোটকেন্দ্র ${((n - 1) % 3) + 1}`, source: 'sample',
  }
})

const symbols = ['প্রতীক ছাড়া', 'নৌকা', 'ধানের শীষ', 'লাঙ্গল', 'হাতপাখা', 'দাঁড়িপাল্লা', 'ফুটবল', 'আপেল', 'মোরগ']
const divisions = ['ঢাকা', 'চট্টগ্রাম', 'রাজশাহী', 'খুলনা', 'বরিশাল', 'সিলেট', 'রংপুর', 'ময়মনসিংহ']
const districtsByDivision: Record<string, string[]> = {
  ঢাকা: ['ঢাকা', 'গাজীপুর', 'নারায়ণগঞ্জ', 'টাঙ্গাইল'], চট্টগ্রাম: ['চট্টগ্রাম', 'কক্সবাজার', 'কুমিল্লা', 'নোয়াখালী'],
  রাজশাহী: ['রাজশাহী', 'বগুড়া', 'পাবনা', 'সিরাজগঞ্জ'], খুলনা: ['খুলনা', 'যশোর', 'কুষ্টিয়া', 'সাতক্ষীরা'],
  বরিশাল: ['বরিশাল', 'ভোলা', 'পটুয়াখালী', 'পিরোজপুর'], সিলেট: ['সিলেট', 'মৌলভীবাজার', 'হবিগঞ্জ', 'সুনামগঞ্জ'],
  রংপুর: ['রংপুর', 'দিনাজপুর', 'কুড়িগ্রাম', 'লালমনিরহাট'], ময়মনসিংহ: ['ময়মনসিংহ', 'জামালপুর', 'শেরপুর', 'নেত্রকোনা'],
}
const localAreas = ['সদর', 'উত্তর', 'দক্ষিণ', 'পৌরসভা ১', 'পৌরসভা ২']

function normalize(value: unknown) {
  return String(value ?? '').trim().toLocaleLowerCase().replace(/[\s\u200b\u200c\u200d_\-:：.,/\\()[\]'’‘“”]/g, '')
}

function mapRows(rows: unknown[][], source: VoterRecord['source']): VoterRecord[] {
  if (rows.length < 2) return []
  const headerIndex = rows.findIndex((row) => row.some((cell) => fieldAliases.name.some((alias) => normalize(cell) === normalize(alias))))
  const headers = (headerIndex >= 0 ? rows[headerIndex] : rows[0]).map(normalize)
  const dataRows = rows.slice((headerIndex >= 0 ? headerIndex : 0) + 1)
  const columnFor = (field: FieldKey) => headers.findIndex((header) => fieldAliases[field].some((alias) => header === normalize(alias)))
  const columns = Object.fromEntries((Object.keys(fieldAliases) as FieldKey[]).map((key) => [key, columnFor(key)])) as Record<FieldKey, number>
  const nameIndex = columns.name
  if (nameIndex < 0) return []
  return dataRows.map((row, index) => {
    const read = (key: FieldKey) => columns[key] < 0 ? '' : String(row[columns[key]] ?? '').trim()
    const name = read('name')
    if (!name) return null
    return {
      id: `${source}-${index}-${normalize(name)}`, name, voterNo: read('voterNo'), serialNo: read('serialNo') || String(index + 1),
      father: read('father'), mother: read('mother'), address: read('address'), center: read('center'), source,
    }
  }).filter((row): row is VoterRecord => Boolean(row))
}

function csvRows(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let value = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (char === '"' && quoted && text[i + 1] === '"') { value += '"'; i += 1 }
    else if (char === '"') quoted = !quoted
    else if (char === ',' && !quoted) { row.push(value.trim()); value = '' }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i += 1
      row.push(value.trim()); value = ''
      if (row.some(Boolean)) rows.push(row)
      row = []
    } else value += char
  }
  row.push(value.trim())
  if (row.some(Boolean)) rows.push(row)
  return rows
}

function splitPdfLine(line: string) {
  const columns = line.split(/\t+|\s{2,}|\s*\|\s*/).map((part) => part.trim()).filter(Boolean)
  if (columns.length > 1) return columns
  const labeled = line.split(/\s+(?=(?:নাম|ভোটার\s*(?:নং|নম্বর)|পিতার\s*নাম|মাতার\s*নাম|ঠিকানা|কেন্দ্র)\s*[:：])/)
  return labeled.length > 1 ? labeled.map((part) => part.trim()) : [line.trim()]
}

function parseDocx(buffer: ArrayBuffer) {
  const archive = unzipSync(new Uint8Array(buffer))
  const documentXml = archive['word/document.xml']
  if (!documentXml) throw new Error('DOCX ফাইলে পাঠযোগ্য ডকুমেন্ট পাওয়া যায়নি।')
  const document = new DOMParser().parseFromString(new TextDecoder().decode(documentXml), 'application/xml')
  const tableRows = Array.from(document.getElementsByTagNameNS('*', 'tr')).map((row) =>
    Array.from(row.getElementsByTagNameNS('*', 'tc')).map((cell) =>
      Array.from(cell.getElementsByTagNameNS('*', 't')).map((text) => text.textContent ?? '').join(' ').trim(),
    ),
  ).filter((row) => row.some(Boolean))
  if (tableRows.length) return tableRows
  const paragraphs = Array.from(document.getElementsByTagNameNS('*', 'p')).map((paragraph) =>
    Array.from(paragraph.getElementsByTagNameNS('*', 't')).map((text) => text.textContent ?? '').join(' ').trim(),
  ).filter(Boolean)
  return paragraphs.map(splitPdfLine)
}

async function parseSqlite(file: File) {
  const SQL = await initSqlJs({ locateFile: () => '/sql-wasm.wasm' })
  const database = new SQL.Database(new Uint8Array(await file.arrayBuffer()))
  try {
    const tableRows = database.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    const tableName = tableRows[0]?.values[0]?.[0]
    if (typeof tableName !== 'string') throw new Error('SQLite ফাইলে কোনো ব্যবহারযোগ্য টেবিল পাওয়া যায়নি।')
    const quotedTable = `"${tableName.replace(/"/g, '""')}"`
    const totalRows = Number(database.exec(`SELECT COUNT(*) FROM ${quotedTable}`)[0]?.values[0]?.[0] ?? 0)
    const result = database.exec(`SELECT * FROM ${quotedTable} LIMIT 5000`)[0]
    if (!result?.columns.length) throw new Error('SQLite টেবিলটি খালি অথবা পাঠযোগ্য নয়।')
    return { rows: [result.columns, ...result.values.map((row) => row.map((value) => value ?? ''))] as unknown[][], totalRows }
  } finally {
    database.close()
  }
}

function PdfPageCard({ record, page, onCreate }: { record: VoterRecord; page: PdfPage; onCreate: (record: VoterRecord) => void }) {
  const terms = [record.name, record.voterNo, record.father, record.mother].filter(Boolean).map(normalize)
  return <article className="pdf-page-card"><div className="pdf-page-heading"><b>পৃষ্ঠা {page.pageNumber}</b><button className="mini-action" onClick={() => onCreate(record)}>স্লিপ তৈরি করুন</button></div><p className="pdf-match-label">মিলেছে: {record.name} · {record.voterNo}</p><div className="pdf-page-text">{page.text.split('\n').map((line, index) => <span className={terms.some((term) => normalize(line).includes(term)) ? 'pdf-highlight' : ''} key={`${page.pageNumber}-${index}`}>{line || '\u00a0'}</span>)}</div></article>
}

async function parsePdf(file: File, onProgress?: (percent: number) => void) {
  GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const bytes = new Uint8Array(await file.arrayBuffer())
  const pdf = await getDocument({ data: bytes }).promise
  const pages: PdfPage[] = []
  const records: VoterRecord[] = []
  let tableHeaders: string[] | null = null
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    onProgress?.(12 + Math.floor((pageNumber / pdf.numPages) * 78))
    const page = await pdf.getPage(pageNumber)
    const content = await page.getTextContent()
    const items = content.items.filter((item) => 'str' in item && item.str.trim()) as { str: string; transform: number[]; width: number }[]
    const lineGroups = new Map<number, { x: number; width: number; text: string }[]>()
    for (const item of items) {
      const y = Math.round(item.transform[5] / 2) * 2
      const line = lineGroups.get(y) ?? []
      line.push({ x: item.transform[4], width: item.width, text: item.str.trim() })
      lineGroups.set(y, line)
    }
    const lines = [...lineGroups.entries()].sort((a, b) => b[0] - a[0]).map(([, line]) => {
      const sorted = line.sort((a, b) => a.x - b.x)
      return sorted.reduce((result, item, index) => {
        if (index === 0) return item.text
        const previous = sorted[index - 1]
        return `${result}${item.x - (previous.x + previous.width) > 10 ? '\t' : ' '}${item.text}`
      }, '')
    }).filter(Boolean)
    const text = lines.join('\n')
    pages.push({ pageNumber, text })
    const pageRows = lines.map(splitPdfLine)
    const headerIndex = pageRows.findIndex((row) => row.some((cell) => fieldAliases.name.some((alias) => normalize(cell) === normalize(alias))) && row.some((cell) => fieldAliases.voterNo.some((alias) => normalize(cell) === normalize(alias))))
    if (headerIndex >= 0) tableHeaders = pageRows[headerIndex]
    if (tableHeaders) {
      const voterNoIndex = tableHeaders.findIndex((cell) => fieldAliases.voterNo.some((alias) => normalize(cell) === normalize(alias)))
      const dataRows = pageRows.filter((row, index) => index !== headerIndex && row.length > voterNoIndex && String(row[voterNoIndex] ?? '').trim())
      const parsedPage = mapRows([tableHeaders, ...dataRows], 'file').map((record) => ({ ...record, id: `pdf-${pageNumber}-${record.id}`, pageNumber }))
      records.push(...parsedPage)
    }
  }
  return { pages, records }
}

function SymbolArtwork({ name, className = '' }: { name: string; className?: string }) {
  const shared = { viewBox: '0 0 100 100', role: 'img', 'aria-label': name, className, fill: 'none', stroke: 'currentColor', strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  if (name === 'প্রতীক ছাড়া') return null
  if (name === 'custom') return <span className={`symbol-custom ${className}`} aria-hidden="true">IMG</span>
  if (name === 'নৌকা') return <svg {...shared}><path d="M12 59h76L75 77H28z" fill="currentColor" opacity=".15"/><path d="M12 59h76L75 77H28zM49 19v40M53 22l25 31H53zM45 28 24 53h21zM18 86c9-6 16 6 25 0s16 6 25 0 16 6 24 0"/></svg>
  if (name === 'ধানের শীষ') return <svg {...shared}><path d="M50 86V22M50 40 31 29m19 20L69 37M50 57 28 48m22 20 23-12"/><path d="M31 29c-9-2-12 3-11 8 7 2 12-1 11-8Zm38 8c9-2 12 3 11 8-7 2-12-1-11-8ZM28 48c-9-2-13 3-11 8 7 2 12-1 11-8Zm45 7c9-2 13 3 11 8-7 2-12-1-11-8Z" fill="currentColor" opacity=".2"/></svg>
  if (name === 'লাঙ্গল') return <svg {...shared}><path d="M24 20v28a16 16 0 0 0 16 16h16M32 20h32M42 64l-7 17M56 64l7 17M38 81h37M70 20v16"/><path d="M70 36c10 0 13 8 13 16H56"/></svg>
  if (name === 'হাতপাখা') return <svg {...shared}><path d="M50 58 42 88M50 58 17 31c-5-4 0-10 5-7l31 23M50 58 33 17c-2-6 6-9 9-3l12 33M50 58l7-43c1-7 9-6 9 1l-2 46M50 58l26-31c5-5 11 0 7 6L58 64M50 58l39-10c7-2 9 6 2 9L58 69"/><path d="M50 58 42 88" strokeWidth="6"/></svg>
  if (name === 'দাঁড়িপাল্লা') return <svg {...shared}><path d="M50 16v65M27 29h46M50 16l-5 6h10zM32 29 20 52h24L32 29Zm36 0L56 52h24L68 29ZM36 81h28M20 52c2 9 22 9 24 0M56 52c2 9 22 9 24 0"/></svg>
  if (name === 'ফুটবল') return <svg {...shared}><circle cx="50" cy="50" r="36"/><path d="m50 33 12 9-5 15H43l-5-15zM50 33l1-19m11 28 17-9M57 57l10 18M43 57 33 75M38 42 22 33m11 42-14 8m48-8 14 8"/></svg>
  if (name === 'আপেল') return <svg {...shared}><path d="M50 36c-12-10-30-4-31 12-2 20 14 38 30 34 16 4 32-14 30-34-1-16-19-22-29-12Z"/><path d="M50 37c0-13 8-20 20-19-3 10-10 16-20 19ZM49 34c-3-8-8-12-15-13"/><path d="M49 35v8"/></svg>
  return <svg {...shared}><path d="M24 61c-8-12-4-28 9-33l6-14 10 10 13-4-2 13 13 9-10 9c5 8 2 19-7 24l-4 13H38l-3-13c-5-2-9-7-11-14Z"/><path d="m25 27-8-10m17 47 8 2m8-35 7 4m-20 42 1 10m23-20 9 8M72 51l11-4"/><circle cx="51" cy="37" r="2" fill="currentColor"/></svg>
}

export function VoterTools({ notify }: { notify: (message: string) => void }) {
  const [tab, setTab] = useState(0)
  const [records, setRecords] = useState<VoterRecord[]>(samples.slice(0, 2))
  const [seats, setSeats] = useState<Seat[]>([{ name: 'ঢাকা-১', voters: 2450, center: 'নমুনা কেন্দ্র ১' }, { name: 'চট্টগ্রাম-২', voters: 1980, center: 'নমুনা কেন্দ্র ২' }])
  const [pdfPages, setPdfPages] = useState<PdfPage[]>([])
  const [query, setQuery] = useState('')
  const [fatherQuery, setFatherQuery] = useState('')
  const [motherQuery, setMotherQuery] = useState('')
  const [voterQuery, setVoterQuery] = useState('')
  const [searchValue, setSearchValue] = useState('')
  const [searchFather, setSearchFather] = useState('')
  const [searchMother, setSearchMother] = useState('')
  const [searchVoterNo, setSearchVoterNo] = useState('')
  const [nidQuery, setNidQuery] = useState('')
  const [searchNid, setSearchNid] = useState('')
  const [searchAddress, setSearchAddress] = useState('')
  const [addressQuery, setAddressQuery] = useState('')
  const [divisionFilter, setDivisionFilter] = useState('')
  const [districtFilter, setDistrictFilter] = useState('')
  const [upazilaFilter, setUpazilaFilter] = useState('')
  const [unionFilter, setUnionFilter] = useState('')
  const [divisionQuery, setDivisionQuery] = useState('')
  const [districtQuery, setDistrictQuery] = useState('')
  const [upazilaQuery, setUpazilaQuery] = useState('')
  const [unionQuery, setUnionQuery] = useState('')
  const [adminToolsEnabled, setAdminToolsEnabled] = useState(false)
  const [searched, setSearched] = useState(false)
  const [uploaded, setUploaded] = useState('')
  const [uploadProgress, setUploadProgress] = useState(0)
  const [parsedPreview, setParsedPreview] = useState<VoterRecord[]>([])
  const [datasetPreview, setDatasetPreview] = useState<DatasetPreview | null>(null)
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState<VoterRecord | null>(null)
  const [symbol, setSymbol] = useState('নৌকা')
  const [customSymbol, setCustomSymbol] = useState('')
  const [candidateName, setCandidateName] = useState('')
  const [slogan, setSlogan] = useState('নমুনা স্লিপ · কেবল ডেমো')
  const [centerOverride, setCenterOverride] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const slipRef = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => {
    const text = normalize(searchValue)
    const father = normalize(searchFather)
    const mother = normalize(searchMother)
    const voterNo = normalize(searchVoterNo)
    const nid = normalize(searchNid)
    const address = normalize(addressQuery)
    const locationFilters = [divisionQuery, districtQuery, upazilaQuery, unionQuery].map(normalize).filter(Boolean)
    return records.filter((row) => (!text || [row.name, row.father, row.mother, row.voterNo, row.serialNo, row.address, row.center].some((value) => normalize(value).includes(text)))
      && (!father || normalize(row.father).includes(father)) && (!mother || normalize(row.mother).includes(mother))
      && (!voterNo || normalize(row.voterNo).includes(voterNo)) && (!nid || normalize(row.voterNo).includes(nid))
      && (!address || normalize(row.address).includes(address))
      && locationFilters.every((location) => normalize(row.address).includes(location)))
  }, [records, searchValue, searchFather, searchMother, searchVoterNo, searchNid, addressQuery, divisionQuery, districtQuery, upazilaQuery, unionQuery])

  function resetVoterFilters() {
    setQuery('')
    setFatherQuery('')
    setMotherQuery('')
    setVoterQuery('')
    setNidQuery('')
    setSearchAddress('')
    setDivisionFilter('')
    setDistrictFilter('')
    setUpazilaFilter('')
    setUnionFilter('')
    setSearchValue('')
    setSearchFather('')
    setSearchMother('')
    setSearchVoterNo('')
    setSearchNid('')
    setAddressQuery('')
    setDivisionQuery('')
    setDistrictQuery('')
    setUpazilaQuery('')
    setUnionQuery('')
    setSearched(false)
  }

  async function useSampleData() {
    setRecords(samples)
    setParsedPreview(samples.slice(0, 5))
    setDatasetPreview({ columns: ['নাম', 'ভোটার নং', 'ক্রমিক', 'পিতার নাম', 'মাতার নাম', 'ঠিকানা', 'কেন্দ্র'], rows: samples.slice(0, 10).map((record) => [record.name, record.voterNo, record.serialNo, record.father, record.mother, record.address, record.center]), totalRows: samples.length })
    setPdfPages([])
    setUploaded('নমুনা ডেটা')
    setUploadProgress(100)
    setSelected(null)
    resetVoterFilters()
    setSearched(true)
    setTab(0)
    notify('২০টি কাল্পনিক নমুনা রেকর্ড সার্চে যোগ হয়েছে')
  }

  async function handleFile(file?: File) {
    if (!file) return
    if (file.size > MAX_IMPORT_BYTES) {
      setUploaded('')
      setDatasetPreview(null)
      setUploadProgress(0)
      setError('ফাইলটি ৩০০ MB-এর বেশি। সর্বোচ্চ ৩০০ MB ফাইল নির্বাচন করুন।')
      return
    }
    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext === 'zip') {
      try {
        let extractedBytes = 0
        const archive = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: ({ name, originalSize }) => {
          if (originalSize > MAX_ARCHIVE_BYTES || extractedBytes + originalSize > MAX_ARCHIVE_BYTES) throw new Error('ZIP-এর আনকমপ্রেসড ফাইলগুলো মোট ৩০০ MB-এর মধ্যে হতে হবে।')
          extractedBytes += originalSize
          return !name.startsWith('__MACOSX/') && /\.(json|csv|xls|xlsx|pdf|sqlite|sqlite3|db|docx)$/i.test(name)
        } })
        const supported = Object.entries(archive).filter(([, bytes]) => bytes.length > 0)
        if (!supported.length) throw new Error('ZIP-এ সমর্থিত JSON, CSV, XLS/XLSX, SQLite, DOCX বা PDF ফাইল পাওয়া যায়নি।')
        const [path, bytes] = supported[0]
        await handleFile(new File([bytes], path.split('/').pop() || 'data.csv'))
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'ZIP ফাইলটি পড়া যায়নি।')
      }
      return
    }
    if (!['json', 'csv', 'xls', 'xlsx', 'pdf', 'sqlite', 'sqlite3', 'db', 'docx'].includes(ext ?? '')) {
      setError('JSON, CSV, XLS/XLSX, SQLite, DOCX, ZIP অথবা searchable PDF ব্যবহার করুন।')
      return
    }
    setBusy(true)
    setError('')
    setUploaded('')
    setDatasetPreview(null)
    setUploadProgress(0)
    setSelected(null)
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      if (ext === 'pdf') {
        const result = await parsePdf(file, setUploadProgress)
        if (!result.pages.some((page) => page.text.trim())) throw new Error('PDF-এ অনুসন্ধানযোগ্য লেখা পাওয়া যায়নি। স্ক্যান করা PDF-এর OCR এই ডেমোতে নেই।')
        setRecords(result.records)
        setParsedPreview(result.records.slice(0, 5))
        setDatasetPreview(result.records.length
          ? { columns: ['নাম', 'ভোটার নং', 'ক্রমিক', 'পিতার নাম', 'মাতার নাম', 'ঠিকানা', 'কেন্দ্র'], rows: result.records.slice(0, 10).map((record) => [record.name, record.voterNo, record.serialNo, record.father, record.mother, record.address, record.center]), totalRows: result.records.length }
          : { columns: ['পৃষ্ঠা', 'পাঠ্য প্রিভিউ'], rows: result.pages.slice(0, 10).map((page) => [String(page.pageNumber), page.text.slice(0, 600)]), totalRows: result.pages.length })
        setPdfPages(result.pages)
        resetVoterFilters()
        setSearched(true)
        setTab(2)
        setUploaded(file.name)
        setUploadProgress(100)
        notify(`${(result.records.length || result.pages.length).toLocaleString('bn-BD')}টি ${result.records.length ? 'রেকর্ড' : 'পাঠ্য পৃষ্ঠা'} ${result.pages.length.toLocaleString('bn-BD')}টি PDF পৃষ্ঠা থেকে পড়া হয়েছে`)
      } else {
        setUploadProgress(18)
        let parsedRows: unknown[][] = []
        let totalRowsOverride: number | null = null
        if (ext === 'json') {
          const value: unknown = JSON.parse(await file.text())
          const list = Array.isArray(value) ? value : value && typeof value === 'object' && 'data' in value && Array.isArray((value as { data: unknown }).data) ? (value as { data: unknown[] }).data : []
          if (!list.length) throw new Error('JSON-এ voter record-এর array বা {"data": [...]} থাকা প্রয়োজন।')
          const keys = Object.keys((list.find((item) => item && typeof item === 'object') ?? {}) as Record<string, unknown>)
          parsedRows = [keys, ...list.filter((item) => item && typeof item === 'object').map((item) => keys.map((key) => (item as Record<string, unknown>)[key]))]
        } else if (ext === 'csv') parsedRows = csvRows(await file.text())
        else if (ext === 'sqlite' || ext === 'sqlite3' || ext === 'db') {
          const table = await parseSqlite(file)
          parsedRows = table.rows
          totalRowsOverride = table.totalRows
        }
        else if (ext === 'docx') parsedRows = parseDocx(await file.arrayBuffer())
        else {
          const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
          if (!firstSheet) throw new Error('Spreadsheet-এ কোনো worksheet পাওয়া যায়নি।')
          parsedRows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, raw: false, defval: '' }) as unknown[][]
        }
        setUploadProgress(72)
        const headers = (parsedRows[0] ?? []).map((cell, index) => String(cell ?? '').trim() || `কলাম ${index + 1}`)
        const rawRows = parsedRows.slice(1).filter((row) => row.some((cell) => String(cell ?? '').trim()))
        if (!headers.length || !rawRows.length) throw new Error('ফাইলে কোনো সারি বা কলাম পাওয়া যায়নি।')
        setDatasetPreview({ columns: headers, rows: rawRows.slice(0, 10).map((row) => headers.map((_, index) => String(row[index] ?? ''))), totalRows: totalRowsOverride ?? rawRows.length })
        const parsed = mapRows(parsedRows, 'file')
        setParsedPreview(parsed.slice(0, 5))
        setPdfPages([])
        if (parsed.length) {
          setRecords(parsed)
          resetVoterFilters()
          setSearched(true)
        } else {
          setRecords([])
          setSearched(false)
        }
        setTab(2)
        setUploaded(file.name)
        setUploadProgress(100)
        notify(`${rawRows.length.toLocaleString('bn-BD')}টি রেকর্ড ব্রাউজারেই পার্স হয়েছে`)
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'ফাইলটি পড়া যায়নি।')
      setUploaded('')
      setUploadProgress(0)
      setParsedPreview([])
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  function beginSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearchValue(query)
    setSearchFather(fatherQuery)
    setSearchMother(motherQuery)
    setSearchVoterNo(voterQuery)
    setSearchNid(nidQuery)
    setAddressQuery(searchAddress)
    setDivisionQuery(divisionFilter)
    setDistrictQuery(districtFilter)
    setUpazilaQuery(upazilaFilter)
    setUnionQuery(unionFilter)
    setSearched(true)
  }

  function createSlip(voter: VoterRecord) {
    setSelected(voter)
    setCenterOverride(voter.center)
    setTab(1)
  }

  function updateSeat(index: number, key: keyof Seat, value: string) {
    setSeats((current) => current.map((seat, row) => row === index ? { ...seat, [key]: key === 'voters' ? Math.max(0, Number(value) || 0) : value } : seat))
  }

  async function downloadPng(share = false) {
    if (!selected || !slipRef.current) {
      notify('স্লিপ বানাতে আগে সার্চ ফলাফলে “স্লিপ তৈরি করুন” বাটন চাপুন')
      return
    }
    await document.fonts.ready
    const canvas = document.createElement('canvas')
    canvas.width = 960
    canvas.height = 1280
    const context = canvas.getContext('2d')
    if (!context) { notify('এই ব্রাউজারে Canvas export চালু নেই'); return }
    context.fillStyle = '#f0f7f2'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = '#ffffff'
    context.fillRect(40, 40, 880, 1200)
    context.strokeStyle = '#16805c'
    context.lineWidth = 5
    context.strokeRect(40, 40, 880, 1200)
    context.fillStyle = '#eaf5ef'
    context.fillRect(43, 43, 874, 190)
    context.textAlign = 'center'
    context.fillStyle = '#087a56'
    context.font = '700 42px "Hind Siliguri", sans-serif'
    context.fillText('ভোটার স্লিপ · ডেমো', 480, 108)
    context.fillStyle = '#73847a'
    context.font = '22px "Hind Siliguri", sans-serif'
    context.fillText('কেবল নমুনা ব্যবহার · সরকারি নথি নয়', 480, 153)
    context.textAlign = 'left'
    const lines: [string, string][] = [
      ['ভোটারের নাম', selected.name], ['ভোটার নম্বর', selected.voterNo || '—'], ['ক্রমিক নম্বর', selected.serialNo || '—'],
      ['পিতার নাম', selected.father || '—'], ['মাতার নাম', selected.mother || '—'], ['ঠিকানা', selected.address || '—'], ['ভোটকেন্দ্র', centerOverride || selected.center || '—'],
    ]
    let y = 280
    for (const [label, value] of lines) {
      context.fillStyle = '#77877d'
      context.font = '22px "Hind Siliguri", sans-serif'
      context.fillText(label, 110, y)
      context.fillStyle = '#20382d'
      context.font = '600 30px "Hind Siliguri", sans-serif'
      context.fillText(value.slice(0, 45), 110, y + 48)
      y += 94
    }
    context.strokeStyle = '#dce8df'
    context.beginPath(); context.moveTo(110, 1040); context.lineTo(850, 1040); context.stroke()
    context.textAlign = 'center'
    context.fillStyle = '#087a56'
    context.font = '700 34px "Hind Siliguri", sans-serif'
    if (candidateName) {
      context.fillStyle = '#50665a'
      context.font = '22px "Hind Siliguri", sans-serif'
      context.fillText(`প্রার্থী / দল: ${candidateName.slice(0, 36)}`, 480, 1080)
    }
    context.fillStyle = '#087a56'
    context.font = '700 30px "Hind Siliguri", sans-serif'
    context.fillText(customSymbol ? 'কাস্টম প্রতীক' : symbol, 480, candidateName ? 1120 : 1090)
    context.fillStyle = '#6f8076'
    context.font = '20px "Hind Siliguri", sans-serif'
    context.fillText(slogan.slice(0, 48), 480, 1170)
    if (customSymbol) {
      const image = new Image()
      image.crossOrigin = 'anonymous'
      image.onload = () => {
        context.drawImage(image, 420, 910, 120, 100)
        saveCanvas(canvas, selected.voterNo, share)
      }
      image.onerror = () => saveCanvas(canvas, selected.voterNo, share)
      image.src = customSymbol
    } else {
      const svg = symbol === 'প্রতীক ছাড়া' ? null : slipRef.current.querySelector('svg')
      if (svg) {
        const image = new Image()
        image.onload = () => { context.drawImage(image, 420, 910, 120, 100); saveCanvas(canvas, selected.voterNo, share) }
        image.onerror = () => saveCanvas(canvas, selected.voterNo, share)
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`
      } else saveCanvas(canvas, selected.voterNo, share)
    }
  }

  const saveCanvas = async (canvas: HTMLCanvasElement, fileName: string, share = false) => {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) { notify('PNG ফাইল তৈরি করা যায়নি'); return }
    const safeName = `voter-slip-${(fileName || 'demo').replace(/[^\w-]/g, '_')}.png`
    if (share && typeof navigator.share === 'function') {
      const file = new File([blob], safeName, { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'ভোটার স্লিপ' })
          return
        } catch (error) {
          if (error instanceof DOMException && error.name === 'AbortError') return
        }
      }
      notify('এই ডিভাইসে সরাসরি শেয়ার নেই; PNG ডাউনলোড করা হয়েছে')
    }
    const link = document.createElement('a')
    link.download = safeName
    const objectUrl = URL.createObjectURL(blob)
    link.href = objectUrl
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  }

  const uploadDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    void handleFile(event.dataTransfer.files[0])
  }

  return <>
    <div className="page-intro"><div className="eyebrow">নাগরিক তথ্য সরঞ্জাম <span className="demo-tag">ডেমো মোড</span></div><h1>ভোটার তথ্য বিডি</h1><p>ফাইল আপনার ব্রাউজারেই পড়া হয়; কোনো তথ্য সার্ভারে পাঠানো হয় না। কেবল আপনার ব্যবহারের অধিকার থাকা তথ্য ব্যবহার করুন।</p></div>
    <div className="voter-warning"><ShieldCheck size={17}/><span><b>গোপনীয়তা:</b> আপলোড করা রেকর্ড শুধু এই ব্রাউজার সেশনে থাকে। সরকারি ভোটার ডেটাবেজের সাথে সংযোগ নেই; searchable text-PDF চলে, scan OCR toggle অনুপলব্ধ।</span></div>
    <div className="tabs" role="tablist" aria-label="ভোটার টুলস">{['অনুসন্ধান ফিল্টার', 'ভোটার স্লিপ জেনারেটর', 'ডেটাবেজ সেন্টার', 'পরিসংখ্যান ও আসন'].map((label, index) => <button role="tab" aria-selected={tab === index} className={tab === index ? 'selected' : ''} onClick={() => setTab(index)} key={label}>{label}</button>)}</div>
    {tab === 0 && <div className="voter-panel">
      <div className="panel-title-row"><div><h2>ভোটার রেকর্ড অনুসন্ধান</h2><p>নাম, NID, ভোটার নম্বর, ঠিকানা ও অভিভাবকের নাম দিয়ে ফিল্টার করুন</p></div><span className="record-count">{records.length.toLocaleString('bn-BD')}টি রেকর্ড</span></div>
      <div className="voter-admin-toggle"><div><b>অ্যাডমিন ফিল্টার</b><small>শুধু ইন্টারফেস টগল; এটি অ্যাক্সেস কন্ট্রোল নয়</small></div><button type="button" role="switch" aria-checked={adminToolsEnabled} onClick={() => setAdminToolsEnabled((enabled) => !enabled)} className={adminToolsEnabled ? 'enabled' : ''}>{adminToolsEnabled ? 'ON' : 'OFF'}</button></div>
      <form className="filter-grid voter-search-form" onSubmit={beginSearch}>
        <label>নাম / যেকোনো তথ্য<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="নাম, ঠিকানা বা কেন্দ্র"/></label>
        <label>পিতার নাম<input value={fatherQuery} onChange={(event) => setFatherQuery(event.target.value)} placeholder="পিতার নাম"/></label>
        <label>মাতার নাম<input value={motherQuery} onChange={(event) => setMotherQuery(event.target.value)} placeholder="মাতার নাম"/></label>
        <label>ভোটার নম্বর<input value={voterQuery} onChange={(event) => setVoterQuery(event.target.value)} placeholder="ভোটার নম্বর"/></label>
        <label>NID / জাতীয় পরিচয়পত্র<input value={nidQuery} onChange={(event) => setNidQuery(event.target.value)} placeholder="NID নম্বর" inputMode="numeric"/></label>
        <label>ঠিকানা<input value={searchAddress} onChange={(event) => setSearchAddress(event.target.value)} placeholder="গ্রাম, ওয়ার্ড বা কেন্দ্র"/></label>
        <label>বিভাগ<select value={divisionFilter} onChange={(event) => { setDivisionFilter(event.target.value); setDistrictFilter(''); setUpazilaFilter(''); setUnionFilter('') }}><option value="">সব বিভাগ</option>{divisions.map((division) => <option key={division}>{division}</option>)}</select></label>
        <label>জেলা<select value={districtFilter} disabled={!divisionFilter} onChange={(event) => { setDistrictFilter(event.target.value); setUpazilaFilter(''); setUnionFilter('') }}><option value="">সব জেলা</option>{(districtsByDivision[divisionFilter] ?? []).map((district) => <option key={district}>{district}</option>)}</select></label>
        <label>থানা / উপজেলা<select value={upazilaFilter} disabled={!districtFilter} onChange={(event) => { setUpazilaFilter(event.target.value); setUnionFilter('') }}><option value="">সব থানা / উপজেলা</option>{localAreas.map((area) => <option key={area}>{area}</option>)}</select></label>
        <label>ইউনিয়ন<select value={unionFilter} disabled={!upazilaFilter} onChange={(event) => setUnionFilter(event.target.value)}><option value="">সব ইউনিয়ন</option>{localAreas.map((area) => <option key={area}>{area}</option>)}</select></label>
        <div className="filter-actions voter-search-actions"><button type="button" className="secondary-button" onClick={resetVoterFilters}>রিসেট</button><button className="primary-button"><Search size={16}/> অনুসন্ধান করুন</button></div>
      </form>
      {searched && <div className="demo-results"><div className="results-label">অনুসন্ধানের ফলাফল <span>{filtered.length.toLocaleString('bn-BD')}টি পাওয়া গেছে</span></div>{filtered.map((record) => <div className="voter-result-group" key={record.id}><article className="voter-result"><div className="result-avatar"><UserRound size={18}/></div><div className="voter-result-copy"><button type="button" className="voter-name-trigger" aria-expanded={selected?.id === record.id} onClick={() => { setSelected((current) => current?.id === record.id ? null : record); setCenterOverride(record.center) }}>{record.name}</button><small>ভোটার নং: {record.voterNo || '—'} · ক্রমিক: {record.serialNo || '—'}</small><small>পিতা: {record.father || '—'} · মাতা: {record.mother || '—'}</small><small>{record.address || 'ঠিকানা নেই'} · {record.center || 'কেন্দ্র নেই'}</small></div><button type="button" className="mini-action" onClick={() => createSlip(record)}>স্লিপ তৈরি করুন</button></article>{selected?.id === record.id && <section className="voter-slip-card inline-voter-slip" ref={slipRef} aria-label={`${record.name} ভোটার তথ্য ও স্লিপ`}><div className="slip-top"><span className="slip-seal">ন</span><span><b>ভোটার তথ্য ও স্লিপ</b><small>NAGORIK SEBA BD · DEMO</small></span></div><div className="slip-rule"/><div className="slip-fields">{[['ভোটারের নাম', record.name], ['ভোটার নম্বর', record.voterNo || '—'], ['ক্রমিক নম্বর', record.serialNo || '—'], ['পিতার নাম', record.father || '—'], ['মাতার নাম', record.mother || '—'], ['ঠিকানা', record.address || '—'], ['ভোটকেন্দ্র', centerOverride || record.center || '—']].map(([label, value]) => <div key={label}><small>{label}</small><b>{value}</b></div>)}</div><div className="slip-symbol">{customSymbol ? <img src={customSymbol} alt="আপলোড করা কাস্টম প্রতীক"/> : symbol !== 'প্রতীক ছাড়া' ? <SymbolArtwork name={symbol}/> : null}</div><div className="slip-symbol-name">{customSymbol ? 'কাস্টম প্রতীক' : symbol}</div>{candidateName && <div className="slip-candidate-name">প্রার্থী / দল: {candidateName}</div>}<div className="slip-slogan">{slogan}</div><div className="slip-disclaimer">এটি একটি ডেমো স্লিপ — সরকারি পরিচয়পত্র নয়</div><div className="inline-slip-actions no-print"><button type="button" onClick={() => void downloadPng()}><ArrowDownToLine size={15}/> PNG ডাউনলোড</button><button type="button" onClick={() => void downloadPng(true)}><Share2 size={15}/> শেয়ার</button><button type="button" onClick={() => window.print()}><FileText size={15}/> প্রিন্ট স্লিপ</button></div></section>}</div>)}{filtered.length === 0 && <p className="no-results">কোনো মিল পাওয়া যায়নি। বানান বা সার্চ ফিল্টার যাচাই করুন।</p>}</div>}{pdfPages.length > 0 && filtered.map((record) => { const page = pdfPages.find((item) => item.pageNumber === record.pageNumber); return page ? <PdfPageCard key={`search-${record.id}`} record={record} page={page} onCreate={createSlip}/> : null })}
      {!searched && records.length === 0 && <p className="no-results">প্রথমে Database Center থেকে একটি ফাইল আপলোড করুন অথবা ২০টি নমুনা ডেটা যোগ করুন।</p>}
    </div>}
    {tab === 1 && <div className="slip-layout"><div className="voter-panel slip-controls"><div className="panel-title-row"><div><h2>Voter Slip Maker 2</h2><p>সার্চ ফলাফল থেকে ভোটার বেছে নিন; সব তথ্য প্রিভিউতে আপডেট হবে</p></div></div>
      <label>সাম্প্রতিক সার্চ / ভোটার নির্বাচন<select value={selected?.id ?? ''} onChange={(event) => { const voter = records.find((record) => record.id === event.target.value); if (voter) { setSelected(voter); setCenterOverride(voter.center) } }}><option value="">ভোটার নির্বাচন করুন</option>{(searched ? filtered : records.slice(0, 20)).map((record) => <option key={record.id} value={record.id}>{record.name} · {record.voterNo || record.serialNo}</option>)}</select></label>
      {selected ? <div className="selected-voter-summary"><b>{selected.name}</b><span>ভোটার নং: {selected.voterNo || '—'} · ক্রমিক: {selected.serialNo || '—'}</span></div> : <div className="empty-slip-tip">সার্চ ফলাফলে “স্লিপ তৈরি করুন” চাপুন বা উপরের তালিকা থেকে ভোটার বেছে নিন।</div>}
      <label>প্রার্থী / দলের নাম<input value={candidateName} onChange={(event) => setCandidateName(event.target.value)} placeholder="ঐচ্ছিক · ডেমো টেমপ্লেট" maxLength={100}/></label><label>ভোটকেন্দ্র<input value={centerOverride} onChange={(event) => setCenterOverride(event.target.value)} placeholder="ভোটকেন্দ্রের নাম"/></label><label>স্লিপের নোট<input value={slogan} onChange={(event) => setSlogan(event.target.value)} placeholder="ডেমো স্লিপের নোট" maxLength={120}/></label>
      <div className="symbol-title">নির্বাচনী প্রতীক <small>ক্লিক করে নির্বাচন করুন</small></div><div className="symbol-grid">{symbols.map((name) => <button type="button" className={symbol === name && !customSymbol ? 'chosen' : ''} key={name} onClick={() => { setSymbol(name); setCustomSymbol('') }}><SymbolArtwork name={name}/><small>{name}</small></button>)}</div>
      <label className="upload-symbol"><Upload size={16}/><span>কাস্টম প্রতীক আপলোড করুন<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 3 * 1024 * 1024) { notify('কাস্টম ছবি ৩ MB-এর মধ্যে হতে হবে'); return } const reader = new FileReader(); reader.onload = () => { setCustomSymbol(String(reader.result)); setSymbol('custom') }; reader.readAsDataURL(file) }}/></span></label>
      <div className="export-actions"><button type="button" onClick={() => void downloadPng()}><ArrowDownToLine size={15}/> PNG ডাউনলোড</button><button type="button" onClick={() => void downloadPng(true)}><Share2 size={15}/> শেয়ার / PNG</button><button type="button" onClick={() => window.print()}><FileText size={15}/> প্রিন্ট</button></div>
    </div><div className="slip-preview-wrap"><div className="preview-heading"><span>লাইভ প্রিভিউ</span><span>কেবল ডেমো</span></div><div className="slip-card voter-slip-card" ref={slipRef}><div className="slip-top"><span className="slip-seal">ন</span><span><b>ভোটার স্লিপ</b><small>NAGORIK SEBA BD · DEMO</small></span></div><div className="slip-rule"/><div className="slip-fields">{[['ভোটারের নাম', selected?.name || 'নির্বাচন করা হয়নি'], ['ভোটার নম্বর', selected?.voterNo || '—'], ['ক্রমিক নম্বর', selected?.serialNo || '—'], ['পিতার নাম', selected?.father || '—'], ['মাতার নাম', selected?.mother || '—'], ['ঠিকানা', selected?.address || '—'], ['ভোটকেন্দ্র', centerOverride || selected?.center || '—']].map(([label, value]) => <div key={label}><small>{label}</small><b>{value}</b></div>)}</div><div className="slip-symbol">{customSymbol ? <img src={customSymbol} alt="আপলোড করা কাস্টম প্রতীক"/> : symbol !== 'প্রতীক ছাড়া' ? <SymbolArtwork name={symbol}/> : null}</div><div className="slip-symbol-name">{customSymbol ? 'কাস্টম প্রতীক' : symbol}</div>{candidateName && <div className="slip-candidate-name">প্রার্থী / দল: {candidateName}</div>}<div className="slip-slogan">{slogan}</div><div className="slip-disclaimer">এটি একটি ডেমো স্লিপ — সরকারি পরিচয়পত্র নয়</div></div></div></div>}
    {tab === 2 && <div className="voter-panel"><div className="panel-title-row"><div><h2>ডেটাবেজ সেন্টার · File Upload Parser</h2><p>JSON, CSV, XLS/XLSX, SQLite/DB ও searchable text-PDF — সবকিছু আপনার ডিভাইসেই পার্স হয়</p></div><button className="secondary-button" onClick={() => void useSampleData()}>নমুনা ভোটার ডেটা লোড করুন (Load 20 Sample Voters)</button></div>
      <label className="upload-zone" onDragOver={(event) => event.preventDefault()} onDrop={uploadDrop}><input ref={inputRef} type="file" accept=".json,.csv,.xls,.xlsx,.sqlite,.sqlite3,.db,.docx,.zip,application/json,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/pdf,.pdf,application/zip" onChange={(event) => void handleFile(event.target.files?.[0])}/><span className="upload-round"><Upload size={20}/></span><b>{busy ? 'ফাইল পার্স হচ্ছে…' : 'ফাইল টেনে আনুন অথবা ব্রাউজ করুন'}</b><small>DB, SQLite, JSON, CSV, XLSX/XLS ও searchable text-PDF · সর্বোচ্চ ৩০০ MB · ফাইল আপনার ডিভাইসেই থাকে</small>{uploaded && <span className="uploaded-file"><FileText size={15}/>{uploaded} · {(datasetPreview?.totalRows ?? 0).toLocaleString('bn-BD')} রেকর্ড</span>}</label>
      {busy && <div className="upload-progress" role="status"><progress max={100} value={uploadProgress} aria-label="ফাইল পার্সের অগ্রগতি"/><span>{uploadProgress.toLocaleString('bn-BD')}%</span></div>}
      {uploaded && datasetPreview && <p className="upload-complete" role="status">✅ আপলোড কমপ্লিট · {datasetPreview.totalRows.toLocaleString('bn-BD')}টি রেকর্ড পার্স হয়েছে</p>}
      <p className="module-alert"><ShieldCheck size={16}/> ৩০০ MB পর্যন্ত ফাইল সমর্থিত। বড় ফাইল পার্সে ডিভাইসের উপলভ্য মেমোরি ও গতির ওপর সময় নির্ভর করবে। কোনো ফাইল সার্ভারে পাঠানো হয় না।</p>
      {error && <p className="parser-error" role="alert">{error}</p>}
      {uploaded && datasetPreview && datasetPreview.rows.length > 0 && <section className="database-preview"><div className="results-label">ডেটাবেজ প্রিভিউ <span>প্রথম {datasetPreview.rows.length.toLocaleString('bn-BD')}টি রেকর্ড · মোট {datasetPreview.totalRows.toLocaleString('bn-BD')}</span></div><div className="database-preview-scroll"><table><thead><tr>{datasetPreview.columns.map((column, index) => <th key={`${column}-${index}`}>{column}</th>)}</tr></thead><tbody>{datasetPreview.rows.map((row, rowIndex) => <tr key={rowIndex}>{datasetPreview.columns.map((_, columnIndex) => <td key={columnIndex}>{row[columnIndex] || '—'}</td>)}</tr>)}</tbody></table></div></section>}
      <div className="pdf-search-row"><label>PDF সার্চ · নাম / পিতার নাম / মাতার নাম<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="নাম, পিতা, মাতা অথবা ভোটার নম্বর"/></label><label>পিতার নাম<input value={fatherQuery} onChange={(event) => setFatherQuery(event.target.value)} placeholder="ঐচ্ছিক"/></label><label>মাতার নাম<input value={motherQuery} onChange={(event) => setMotherQuery(event.target.value)} placeholder="ঐচ্ছিক"/></label><label>ভোটার / NID নম্বর<input value={voterQuery} onChange={(event) => setVoterQuery(event.target.value)} placeholder="ঐচ্ছিক"/></label><label>ঠিকানা<input value={searchAddress} onChange={(event) => setSearchAddress(event.target.value)} placeholder="ঐচ্ছিক"/></label><button type="button" className="secondary-button" onClick={() => { setSearchValue(query); setSearchFather(fatherQuery); setSearchMother(motherQuery); setSearchVoterNo(voterQuery); setSearchNid(nidQuery); setAddressQuery(searchAddress); setSearched(true) }}><Search size={15}/> PDF সার্চ</button></div>
      {pdfPages.length > 0 && <div className="pdf-page-list"><div className="results-label">PDF টেক্সট প্রিভিউ <span>{pdfPages.length} পৃষ্ঠা · {filtered.length}টি মিল</span></div>{filtered.map((record) => { const page = pdfPages.find((item) => item.pageNumber === record.pageNumber); return page ? <PdfPageCard key={record.id} record={record} page={page} onCreate={createSlip}/> : null })}{filtered.length === 0 && <p className="no-results">এই ফিল্টারে কোনো PDF রেকর্ড পাওয়া যায়নি।</p>}</div>}
      {!pdfPages.length && <div className="pdf-empty"><FileText size={25}/><b>সার্চযোগ্য PDF আপলোড করুন</b><span>টেক্সট PDF-এর নাম, পিতার নাম, মাতার নাম ও ভোটার নম্বর দিয়ে পৃষ্ঠা ফিল্টার করে মিলের লাইন হাইলাইট হবে। স্ক্যান করা PDF-এ OCR নেই।</span></div>}
    </div>}
    {tab === 3 && <div className="voter-panel"><div className="panel-title-row"><div><h2>ভোটার পরিসংখ্যান ও আসন ব্যবস্থাপনা</h2><p>শুধু aggregate demo data; কোনো সরকারি ভোটার উৎস নয়</p></div><span className="record-count">{records.length.toLocaleString('bn-BD')}টি রেকর্ড</span></div><div className="sample-stats-grid"><div><small>মোট রেকর্ড</small><b>{records.length.toLocaleString('bn-BD')}</b></div><div><small>PDF-এ পৃষ্ঠা-যুক্ত</small><b>{records.filter((record) => record.pageNumber).length.toLocaleString('bn-BD')}</b></div><div><small>এই সেশনে আপলোড</small><b>{records.filter((record) => record.source === 'file').length.toLocaleString('bn-BD')}</b></div></div><section className="seat-table"><div className="seat-manager-heading"><h3>Polling Seat Management</h3><button type="button" onClick={() => setSeats((current) => [...current, { name: `নতুন আসন ${current.length + 1}`, voters: 0, center: '' }])}>+ নতুন আসন যোগ করুন</button></div><div className="seat-manager-row seat-manager-labels"><span>আসন</span><span>ভোটার সংখ্যা</span><span>ভোটকেন্দ্র</span><span>অ্যাকশন</span></div>{seats.map((seat, index) => <div className="seat-manager-row" key={`${seat.name}-${index}`}><input aria-label={`আসন ${index + 1} নাম`} value={seat.name} onChange={(event) => updateSeat(index, 'name', event.target.value)}/><input aria-label={`আসন ${index + 1} ভোটার সংখ্যা`} type="number" min={0} value={seat.voters} onChange={(event) => updateSeat(index, 'voters', event.target.value)}/><input aria-label={`আসন ${index + 1} ভোটকেন্দ্র`} value={seat.center} onChange={(event) => updateSeat(index, 'center', event.target.value)}/><button type="button" onClick={() => setSeats((current) => current.filter((_, row) => row !== index))} disabled={seats.length === 1}>সরান</button></div>)}</section><p className="no-results">আসন ও ভোটার সংখ্যা পরিবর্তনগুলো ডেমো সেশনে থাকে; অনুমোদিত নির্বাচন কমিশন ডেটার সাথে সিঙ্ক হয় না।</p></div>}
    <div className="voter-footer-note"><ShieldCheck size={15}/> রেকর্ড কেবল বর্তমান পৃষ্ঠা/ব্রাউজার সেশনে থাকে; সেশন শেষে মুছে যায়।</div>
    <style jsx global>{`
      .record-count{font-size:10px;color:#087a56;background:#eef7f1;border-radius:20px;padding:6px 9px;white-space:nowrap}.voter-search-form{align-items:end}.voter-search-actions{grid-column:1/-1;justify-content:flex-end;margin-top:2px}.voter-result{align-items:flex-start}.voter-result-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:3px}.voter-result-copy b{font-size:12px}.voter-result-copy small{font-size:10px;color:#74847b;line-height:1.5}.mini-action{align-self:center;flex:none;border:1px solid #d9e9df;background:#f1f8f3;color:#087a56;border-radius:7px;padding:8px 10px;font:inherit;font-size:10px;font-weight:700}.mini-action:hover{background:#e4f3e9}.no-results,.empty-slip-tip{padding:14px;border-radius:8px;background:#f5f8f6;color:#718078;font-size:11px;line-height:1.6}.selected-voter-summary{display:grid;gap:4px;padding:11px;background:#eff8f2;border:1px solid #dcebe2;border-radius:8px}.selected-voter-summary b{font-size:12px;color:#087a56}.selected-voter-summary span{font-size:10px;color:#708077}.symbol-grid button{display:grid;justify-items:center;gap:6px}.symbol-grid svg{width:32px;height:32px;color:#087a56}.symbol-grid button.chosen{border-color:#087a56;background:#eef8f1;box-shadow:0 0 0 2px #087a561a}.symbol-grid small{font-size:9px}.symbol-custom{display:grid;place-items:center;width:32px;height:32px;border-radius:8px;background:#eaf5ef;color:#087a56;font-size:9px;font-weight:700}.upload-symbol{position:relative;display:flex;align-items:center;gap:8px;cursor:pointer}.upload-symbol input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.upload-symbol span{font-size:11px}.slip-fields{display:grid;grid-template-columns:1fr 1fr;gap:10px 15px}.slip-fields>div{display:grid;gap:2px;min-width:0}.slip-fields small{font-size:9px;color:#78877e}.slip-fields b{font-size:11px;color:#21382d;overflow-wrap:anywhere}.voter-slip-card{max-width:440px;margin:0 auto;padding:22px}.voter-slip-card .slip-symbol{display:grid;place-items:center;height:76px;margin-top:15px}.voter-slip-card .slip-symbol svg,.voter-slip-card .slip-symbol img{width:64px;height:64px;object-fit:contain;color:#087a56}.voter-slip-card .slip-symbol-name{text-align:center;color:#087a56;font-weight:700}.slip-slogan{text-align:center;margin-top:8px;color:#42594c;font-size:10px;overflow-wrap:anywhere}.slip-disclaimer{text-align:center;margin-top:10px;color:#8b9690;font-size:8px}.pdf-search-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end;gap:10px;margin-top:18px}.pdf-search-row label{display:grid;gap:6px;color:#586b61;font-size:10px}.pdf-search-row button{width:max-content}.pdf-page-list{display:grid;gap:12px;margin-top:18px}.pdf-page-card{border:1px solid #e1eae4;border-radius:10px;background:#fff;padding:13px}.pdf-page-heading{display:flex;align-items:center;justify-content:space-between}.pdf-page-heading>b{font-size:12px;color:#087a56}.pdf-match-label{font-size:10px;color:#63766a;margin:7px 0}.pdf-page-text{max-height:300px;overflow:auto;display:flex;flex-direction:column;gap:2px;background:#fbfcfb;border:1px solid #edf1ee;border-radius:7px;padding:10px;font-family:monospace;font-size:10px;line-height:1.7;white-space:pre-wrap}.pdf-page-text span{padding:1px 4px;border-radius:3px}.pdf-page-text .pdf-highlight{background:#fff19a;color:#493d00}.parser-error{padding:10px 12px;border:1px solid #f1d4d1;border-radius:8px;background:#fff3f2;color:#9b4138;font-size:11px;line-height:1.5}.sample-stats-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.sample-stats-grid>div{display:grid;gap:5px;padding:16px;border:1px solid #e3ebe6;border-radius:10px;background:#fbfdfb}.sample-stats-grid small{color:#75847c;font-size:10px}.sample-stats-grid b{font-size:22px;color:#087a56}.voter-panel .panel-title-row{gap:12px}.voter-panel .panel-title-row h2{margin-top:0}.voter-panel .panel-title-row p{line-height:1.5}
      @media(max-width:720px){.pdf-search-row{grid-template-columns:1fr}.sample-stats-grid{grid-template-columns:1fr}.voter-search-actions{grid-column:auto;justify-content:stretch}.voter-search-actions button{flex:1}.voter-result{flex-wrap:wrap}.voter-result-copy{width:calc(100% - 50px)}.mini-action{margin-left:45px}.seat-manager-row{grid-template-columns:1fr 1fr}.seat-manager-labels{display:none}.voter-panel .panel-title-row{align-items:flex-start;flex-wrap:wrap}.voter-panel .panel-title-row>.secondary-button{width:100%;white-space:normal}.seat-manager-row{grid-template-columns:1fr 1fr}.seat-manager-labels{display:none}.slip-fields{gap:9px}.voter-slip-card{padding:16px}}
      @media print{body *{visibility:hidden!important}.voter-slip-card,.voter-slip-card *{visibility:visible!important}.voter-slip-card{position:fixed!important;inset:20mm auto auto 20mm!important;width:160mm!important;max-width:none!important;box-shadow:none!important;background:#fff!important;color:#172b26!important}.slip-controls,.tabs,.topbar,.sidebar,.page-intro,.voter-warning,.voter-footer-note,.preview-heading,.no-print{display:none!important}}
      .voter-name-trigger{width:max-content;max-width:100%;padding:0;border:0;background:transparent;color:#087a56;text-align:left;font:inherit;font-size:12px;font-weight:700;cursor:pointer}.voter-name-trigger:hover{text-decoration:underline}.voter-name-trigger:focus-visible,.inline-slip-actions button:focus-visible{outline:3px solid #6fb49a;outline-offset:3px;border-radius:4px}.voter-result-group{display:grid;gap:8px}.inline-voter-slip{width:min(100%,560px);margin:0 auto 10px}.inline-slip-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}.inline-slip-actions button{display:inline-flex;align-items:center;gap:6px;border:1px solid #d9e9df;background:#f1f8f3;color:#087a56;border-radius:7px;padding:8px 10px;font:inherit;font-size:10px;font-weight:700}.upload-progress{display:flex;align-items:center;gap:10px;padding:0 10px 12px;color:#087a56;font-size:10px}.upload-progress progress{width:100%;height:8px;accent-color:#087a56}.database-preview{margin-top:15px;padding:14px;border:1px solid #e4ebe7;border-radius:10px;background:#fff}.database-preview-scroll{overflow:auto;margin-top:9px}.database-preview table{min-width:760px;width:100%;border-collapse:collapse;font-size:10px}.database-preview th,.database-preview td{padding:8px;border:1px solid #e4ebe7;text-align:left;vertical-align:top}.database-preview th{background:#f2f7f4;color:#426354}.database-preview td{color:#52695e;max-width:180px;overflow-wrap:anywhere}.ocr-toggle-row{margin:12px 0;cursor:not-allowed}.ocr-toggle-row input{accent-color:#087a56}.voter-admin-toggle{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:10px 0;padding:11px 13px;border:1px solid #e3ebe6;border-radius:8px;background:#fafcfb}.voter-admin-toggle div{display:grid;gap:3px}.voter-admin-toggle b{font-size:10px;color:#3c5849}.voter-admin-toggle small{font-size:8px;color:#849188}.voter-admin-toggle button{min-width:48px;border:1px solid #dce7e0;border-radius:99px;background:#f1f4f2;color:#75827b;padding:6px 9px;font-size:9px;font-weight:700}.voter-admin-toggle button.enabled{background:#eaf6ef;border-color:#b9d8c5;color:#087a56}.slip-candidate-name{font-size:9px;color:#64776d}.seat-manager-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px;border-bottom:1px solid #e9efeb}.seat-manager-heading h3{margin:0;font-size:11px}.seat-manager-heading button,.seat-manager-row button{border:1px solid #dce9e0;border-radius:6px;background:#f4f8f5;color:#087a56;padding:7px 9px;font:inherit;font-size:9px}.seat-manager-row{display:grid;grid-template-columns:1.2fr .8fr 1.4fr .55fr;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #eef2ef}.seat-manager-row:last-child{border-bottom:0}.seat-manager-row input{min-width:0;width:100%;border:1px solid #e4ebe7;border-radius:6px;padding:7px;background:#fff;font-size:9px}.seat-manager-row button:disabled{opacity:.5;cursor:not-allowed}.seat-manager-labels{background:#f8faf9;color:#7c8b83;font-size:8px;font-weight:700}
      .upload-complete{margin:0;padding:10px 12px;border:1px solid #cce6d5;border-radius:8px;background:#eff9f2;color:#087a56;font-size:11px;font-weight:700}.database-preview table{min-width:0}.database-preview th{white-space:nowrap}@media(max-width:720px){.database-preview{padding:10px}.inline-slip-actions{justify-content:stretch}.inline-slip-actions button{flex:1;justify-content:center}}
    `}</style>
  </>
}
