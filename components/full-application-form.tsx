'use client'

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, Clipboard, Download, ExternalLink, FileCheck2, Globe2, ShieldCheck, Upload } from 'lucide-react'

type FormValues = {
  personBn: string; personEn: string; birthDate: string; deathPlace: string; sex: string; birthplaceCountry: string; birthplaceDivision: string; birthplaceDistrict: string; birthplaceUpazila: string; birthplaceUnion: string; birthplaceWard: string
  fatherBn: string; fatherEn: string; fatherBrn: string; fatherNid: string; motherBn: string; motherEn: string; motherBrn: string; motherNid: string
  permanentCountry: string; permanentDivision: string; permanentDistrict: string; permanentUpazila: string; permanentUnion: string; permanentWard: string; permanentAddress: string
  currentCountry: string; currentDivision: string; currentDistrict: string; currentUpazila: string; currentUnion: string; currentWard: string; currentAddress: string; applicantName: string; mobile: string; applicationId: string; addressTypes: string[]; embassyBirth: boolean
}
const emptyForm: FormValues = { personBn: '', personEn: '', birthDate: '', deathPlace: '', sex: '', birthplaceCountry: 'বাংলাদেশ', birthplaceDivision: '', birthplaceDistrict: '', birthplaceUpazila: '', birthplaceUnion: '', birthplaceWard: '', fatherBn: '', fatherEn: '', fatherBrn: '', fatherNid: '', motherBn: '', motherEn: '', motherBrn: '', motherNid: '', permanentCountry: 'বাংলাদেশ', permanentDivision: '', permanentDistrict: '', permanentUpazila: '', permanentUnion: '', permanentWard: '', permanentAddress: '', currentCountry: 'বাংলাদেশ', currentDivision: '', currentDistrict: '', currentUpazila: '', currentUnion: '', currentWard: '', currentAddress: '', applicantName: '', mobile: '', applicationId: '', addressTypes: ['জন্মস্থান', 'স্থায়ী ঠিকানা', 'বর্তমান ঠিকানা'], embassyBirth: false }
const countryCodes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ')
const displayNames = new Intl.DisplayNames(['bn'], { type: 'region' })
export const countryOptions = countryCodes.map((code) => [code, displayNames.of(code) ?? code] as const).sort((a, b) => a[1].localeCompare(b[1], 'bn'))
export const divisions = ['ঢাকা', 'চট্টগ্রাম', 'রাজশাহী', 'খুলনা', 'বরিশাল', 'সিলেট', 'রংপুর', 'ময়মনসিংহ']
export const districtsByDivision: Record<string, string[]> = { ঢাকা: ['ঢাকা', 'গাজীপুর', 'নারায়ণগঞ্জ', 'টাঙ্গাইল', 'ফরিদপুর'], চট্টগ্রাম: ['চট্টগ্রাম', 'কক্সবাজার', 'কুমিল্লা', 'নোয়াখালী', 'চাঁদপুর'], রাজশাহী: ['রাজশাহী', 'বগুড়া', 'পাবনা', 'সিরাজগঞ্জ', 'নাটোর'], খুলনা: ['খুলনা', 'যশোর', 'কুষ্টিয়া', 'সাতক্ষীরা', 'বাগেরহাট'], বরিশাল: ['বরিশাল', 'ভোলা', 'পটুয়াখালী', 'পিরোজপুর', 'ঝালকাঠি'], সিলেট: ['সিলেট', 'মৌলভীবাজার', 'হবিগঞ্জ', 'সুনামগঞ্জ'], রংপুর: ['রংপুর', 'দিনাজপুর', 'কুড়িগ্রাম', 'লালমনিরহাট', 'গাইবান্ধা'], ময়মনসিংহ: ['ময়মনসিংহ', 'জামালপুর', 'শেরপুর', 'নেত্রকোনা'] }
export const demoLocalities = ['সদর', 'উত্তর', 'দক্ষিণ', 'পৌরসভা ১', 'পৌরসভা ২']
const documentTypes = ['নিবন্ধকের প্রত্যয়নপত্র', 'নিবন্ধনাধীন ব্যাক্তির জাতীয় পরিচয়পত্র', 'প্রাথমিক স্কুল সার্টিফিকেট (পিএসসি)', 'জুনিয়র স্কুল সার্টিফিকেট (জেএসসি)', 'নিবন্ধনাধীন ব্যক্তির এস এস সি সার্টিফিকেট', 'পিতার জাতীয় পরিচয়পত্র', 'মাতার জাতীয় পরিচয়পত্র', 'হাতে লিখা বইয়ের সত্যায়িত কপি', 'হাতে লিখা সনদের কপি', 'ইস্যু সম্পর্কিত ফাইল', 'ই পি আই কার্ড', 'পিতার জন্ম নিবন্ধন সনদ', 'মাতার জন্ম নিবন্ধন সনদ', 'স্থায়ী ঠিকানার প্রমাণ', 'বর্তমান ঠিকানার প্রমাণ', 'পিতার পাসপোর্টের স্ক্যান করা কপি', 'মাতার পাসপোর্টের স্ক্যান করা কপি', 'পিতার পাসপোর্ট সাইজের ছবি', 'মাতার পাসপোর্ট সাইজের ছবি', 'নিবন্ধনাধীন ব্যক্তির পাসপোর্ট সাইজের ছবি', 'পিতার মৃত্যুর প্রমাণ', 'মাতার মৃত্যুর প্রমাণ', 'চিকিৎসা প্রতিষ্ঠানের ছাড়পত্র', 'স্থায়ী ঠিকানার প্রমাণ (কর রশিদ/দলিল/ বিদ্যুৎ বিল )', 'পিতার জন্ম নিবন্ধন নম্বরসহ সনদ', 'মাতার জন্ম নিবন্ধন নম্বরসহ সনদ', 'চিকিৎসা প্রতিষ্ঠান প্রদত্ত জন্ম সংক্রান্ত সনদ', 'স্থায়ী ঠিকানার কর প্রমাণপত্র', 'পিতার জন্ম নিবন্ধন সনদ (নম্বরসহ)', 'মাতার জন্ম নিবন্ধন সনদ (নম্বরসহ)', 'চিকিৎসক কর্তৃক প্রত্যায়ন পত্র', 'স্থায়ী ঠিকানার প্রমাণ (হালনাগাদ)', 'পিতার জন্ম নিবন্ধন সনদ (ক্রমিক নম্বরসহ)', 'মাতার জন্ম নিবন্ধন সনদ (ক্রমিক নম্বরসহ)', 'অঙ্গীকারনাম', 'বিবিধ প্রত্যয়ন', 'অন্যান্য প্রাসঙ্গিক কাগজপত্র']
const portalForService: Record<string, { label: string; url: string }> = {
  'নতুন জন্ম নিবন্ধন': { label: 'BDRIS', url: 'https://bdris.gov.bd' },
  'জন্ম নিবন্ধন আবেদন': { label: 'BDRIS', url: 'https://bdris.gov.bd' },
  'মৃত্যু নিবন্ধন': { label: 'BDRIS', url: 'https://bdris.gov.bd' },
  'তথ্য সংশোধন': { label: 'BDRIS', url: 'https://bdris.gov.bd' },
  'সনদ যাচাই': { label: 'Everify BDRIS', url: 'https://everify.bdris.gov.bd' },
  'নিবন্ধন যাচাই': { label: 'Everify BDRIS', url: 'https://everify.bdris.gov.bd' },
  'EkappBD সেবা': { label: 'EkappBD', url: 'https://ekappbd.com' },
  'নাগরিক সনদ আবেদন': { label: 'EkappBD', url: 'https://ekappbd.com' },
  'BDFast সেবা': { label: 'BDFast', url: 'https://bdfast.app' },
  'অন্যান্য নাগরিক সেবা': { label: 'BDFast', url: 'https://bdfast.app' },
  'EasyApp সেবা': { label: 'EasyApp', url: 'https://easyapp.com.bd' },
}
const steps = ['নিবন্ধনাধীন ব্যক্তির তথ্য', 'জন্মস্থান ও স্থায়ী ঠিকানা', 'পিতা-মাতার তথ্য', 'বর্তমান ঠিকানা ও সংযুক্তি'] as const

type AddressPrefix = 'birthplace' | 'permanent' | 'current'
type LocalAttachment = { id: string; name: string; type: string; url: string; category: string }

function AddressCascade({ title, prefix, values, onChange }: { title: string; prefix: AddressPrefix; values: FormValues; onChange: (updates: Partial<FormValues>) => void }) {
  const keys = { country: `${prefix}Country` as keyof FormValues, division: `${prefix}Division` as keyof FormValues, district: `${prefix}District` as keyof FormValues, upazila: `${prefix}Upazila` as keyof FormValues, union: `${prefix}Union` as keyof FormValues, ward: `${prefix}Ward` as keyof FormValues }
  const update = (key: keyof typeof keys, value: string) => {
    const order: (keyof typeof keys)[] = ['country', 'division', 'district', 'upazila', 'union', 'ward']
    const changedIndex = order.indexOf(key)
    const updates = Object.fromEntries([[keys[key], value], ...order.slice(changedIndex + 1).map((child) => [keys[child], ''])]) as Partial<FormValues>
    onChange(updates)
  }
  const fieldValue = (key: keyof typeof keys) => String(values[keys[key]] ?? '')
  const selectedCountry = fieldValue('country')
  const selectedDivision = fieldValue('division')
  const selectedDistrict = fieldValue('district')
  return <fieldset className="address-cascade"><legend>{title}</legend><div className="application-fields">
    <label>দেশ<select value={selectedCountry} onChange={(event) => update('country', event.target.value)}>{countryOptions.map(([code, name]) => <option key={code} value={code === 'BD' ? 'বাংলাদেশ' : name}>{name}</option>)}</select></label>
    <label>বিভাগ<select value={selectedDivision} disabled={selectedCountry !== 'বাংলাদেশ'} onChange={(event) => update('division', event.target.value)}><option value="">বিভাগ নির্বাচন করুন</option>{divisions.map((item) => <option key={item}>{item}</option>)}</select></label>
    <label>জেলা<select value={selectedDistrict} disabled={!selectedDivision || selectedCountry !== 'বাংলাদেশ'} onChange={(event) => update('district', event.target.value)}><option value="">জেলা নির্বাচন করুন</option>{(districtsByDivision[String(selectedDivision)] ?? []).map((item) => <option key={item}>{item}</option>)}</select></label>
    <label>উপজেলা<select value={fieldValue('upazila')} disabled={!selectedDistrict || selectedCountry !== 'বাংলাদেশ'} onChange={(event) => update('upazila', event.target.value)}><option value="">উপজেলা নির্বাচন করুন</option>{demoLocalities.map((item) => <option key={item}>{item}</option>)}</select></label>
    <label>ইউনিয়ন<select value={fieldValue('union')} disabled={!fieldValue('upazila') || selectedCountry !== 'বাংলাদেশ'} onChange={(event) => update('union', event.target.value)}><option value="">ইউনিয়ন নির্বাচন করুন</option>{demoLocalities.map((item) => <option key={item}>{item}</option>)}</select></label>
    <label>ওয়ার্ড<select value={fieldValue('ward')} disabled={!fieldValue('union') || selectedCountry !== 'বাংলাদেশ'} onChange={(event) => update('ward', event.target.value)}><option value="">ওয়ার্ড নির্বাচন করুন</option>{Array.from({ length: 9 }, (_, index) => String(index + 1)).map((item) => <option key={item}>{item}</option>)}</select></label>
  </div>{selectedCountry !== 'বাংলাদেশ' && <small className="address-cascade-note">বিদেশি ঠিকানার বিস্তারিত নিচের ঠিকানা ঘরে লিখুন।</small>}<small className="address-cascade-note">বাংলাদেশের উপজেলা ও ইউনিয়ন তালিকা এখানে ডেমো বিকল্প হিসেবে দেখানো হচ্ছে।</small></fieldset>
}

export function FullApplicationForm({ service, draftScope, onClose }: { service: string; draftScope: string; onClose: () => void }) {
  const portal = portalForService[service] ?? portalForService['নতুন জন্ম নিবন্ধন']
  const draftKey = `nagorik-seba-draft-v2-${draftScope}-${service}`
  const [values, setValues] = useState<FormValues>(() => {
    if (typeof window === 'undefined') return emptyForm
    try { return { ...emptyForm, ...JSON.parse(window.sessionStorage.getItem(draftKey) ?? '{}') } }
    catch { return emptyForm }
  })
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState<'smart' | 'official'>('smart')
  const [savedAt, setSavedAt] = useState('')
  const [attachments, setAttachments] = useState<LocalAttachment[]>([])
  const [selectedDocumentType, setSelectedDocumentType] = useState(documentTypes[0])
  const attachmentUrlsRef = useRef<string[]>([])
  const [copyState, setCopyState] = useState('')
  const isDeathRegistration = service.includes('মৃত্যু')

  useEffect(() => () => attachmentUrlsRef.current.forEach((url) => URL.revokeObjectURL(url)), [])
  const [applicationRecorded, setApplicationRecorded] = useState(false)
  const progress = useMemo(() => Math.round(((step + 1) / steps.length) * 100), [step])

  function updateMany(updates: Partial<FormValues>) {
    const next = { ...values, ...updates }
    setValues(next)
    try { window.sessionStorage.setItem(draftKey, JSON.stringify(next)); setSavedAt(new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })) }
    catch { setSavedAt('এই ট্যাবে সংরক্ষিত') }
    setApplicationRecorded(false)
  }

  function updateValue<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    updateMany({ [key]: value } as Partial<FormValues>)
  }

  function handleAttachmentChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    if (!files.length) return
    if (attachments.length + files.length > 8 || files.some((file) => file.size > 10 * 1024 * 1024)) {
      setCopyState('সর্বোচ্চ ৮টি ফাইল নির্বাচন করুন; প্রতিটি ফাইল ১০ MB-এর মধ্যে হতে হবে।')
      event.target.value = ''
      return
    }
    const additions = files.map((file) => {
      const url = URL.createObjectURL(file)
      attachmentUrlsRef.current.push(url)
      return { id: `${file.name}-${file.lastModified}-${Math.random()}`, name: file.name, type: file.type, url, category: selectedDocumentType }
    })
    setAttachments((current) => [...current, ...additions])
    setCopyState('ফাইলগুলো শুধু এই ব্রাউজার সেশনে নির্বাচিত আছে; মূল পোর্টালে আলাদাভাবে জমা দিন।')
    event.target.value = ''
  }

  function removeAttachment(id: string) {
    const removed = attachments.find((file) => file.id === id)
    if (removed) {
      URL.revokeObjectURL(removed.url)
      attachmentUrlsRef.current = attachmentUrlsRef.current.filter((url) => url !== removed.url)
    }
    setAttachments((current) => current.filter((file) => file.id !== id))
  }

  function copyAndOpen() {
    const payload = [
      `সেবা: ${service}`, `পোর্টাল: ${portal.label}`, '',
      `নিবন্ধনাধীন ব্যক্তির নাম (বাংলা): ${values.personBn}`, `নাম (English): ${values.personEn}`, `${isDeathRegistration ? 'মৃত্যুর তারিখ' : 'জন্ম তারিখ'}: ${values.birthDate}`, `লিঙ্গ: ${values.sex}`,
      `অবস্থান নির্বাচন: ${values.addressTypes.join(', ')}${values.embassyBirth ? ' · বাংলাদেশ দূতাবাসে আবেদন' : ''}`,
      `${isDeathRegistration ? 'মৃত্যুস্থানের ঠিকানা' : 'জন্মস্থান'}: ${values.birthplaceCountry}, ${values.birthplaceDivision}, ${values.birthplaceDistrict}, ${values.birthplaceUpazila}, ${values.birthplaceUnion}, ${values.birthplaceWard} ${values.deathPlace}`,
      `পিতা: ${values.fatherBn} / ${values.fatherEn}; BRN: ${values.fatherBrn}; NID: ${values.fatherNid}`,
      `মাতা: ${values.motherBn} / ${values.motherEn}; BRN: ${values.motherBrn}; NID: ${values.motherNid}`,
      `স্থায়ী ঠিকানা: ${values.permanentCountry}, ${values.permanentDivision}, ${values.permanentDistrict}, ${values.permanentUpazila}, ${values.permanentUnion}, ওয়ার্ড ${values.permanentWard}, ${values.permanentAddress}`,
      `বর্তমান ঠিকানা: ${values.currentCountry}, ${values.currentDivision}, ${values.currentDistrict}, ${values.currentUpazila}, ${values.currentUnion}, ওয়ার্ড ${values.currentWard}, ${values.currentAddress}`, `আবেদনকারীর নাম: ${values.applicantName}`, `মোবাইল: ${values.mobile}`,
      `সংযুক্তি: ${attachments.length ? attachments.map((file) => `${file.category}: ${file.name}`).join(', ') : 'কোনো সংযুক্তি নেই'}`,
    ].join('\n')
    const portalWindow = window.open(portal.url, '_blank')
    if (portalWindow) portalWindow.opener = null
    else setCopyState('পপ-আপ ব্লক হয়েছে। পপ-আপ অনুমতি দিন অথবা মোড ২-এর মূল সাইট লিংক ব্যবহার করুন।')
    navigator.clipboard?.writeText(payload).then(() => setCopyState('ফরমের তথ্য কপি হয়েছে। মূল সাইটে পেস্ট করে আবেদন সম্পন্ন করুন।')).catch(() => setCopyState('মূল সাইট খোলা হয়েছে। Clipboard অনুমতি না থাকলে তথ্যগুলো নিচের সারাংশ থেকে কপি করুন।'))
  }

  function downloadCopy() {
    const rows: [string, string][] = [
      ['সেবা', service], ['পোর্টাল', portal.label], [isDeathRegistration ? 'মৃত ব্যক্তির নাম (বাংলা)' : 'নিবন্ধনাধীন ব্যক্তির নাম (বাংলা)', values.personBn], ['নাম (English)', values.personEn], [isDeathRegistration ? 'মৃত্যুর তারিখ' : 'জন্ম তারিখ', values.birthDate], ['লিঙ্গ', values.sex],
      ['ঠিকানা নির্বাচন', `${values.addressTypes.join(', ')}${values.embassyBirth ? ' · বাংলাদেশ দূতাবাস' : ''}`], [isDeathRegistration ? 'মৃত্যুস্থান' : 'জন্মস্থান', `${values.birthplaceCountry}, ${values.birthplaceDivision}, ${values.birthplaceDistrict}, ${values.birthplaceUpazila}, ${values.birthplaceUnion}, ${values.birthplaceWard}, ${values.deathPlace}`], ['পিতার নাম', `${values.fatherBn} / ${values.fatherEn}`], ['পিতার BRN / NID', `${values.fatherBrn} / ${values.fatherNid}`], ['মাতার নাম', `${values.motherBn} / ${values.motherEn}`], ['মাতার BRN / NID', `${values.motherBrn} / ${values.motherNid}`],
      ['স্থায়ী ঠিকানা', `${values.permanentCountry}, ${values.permanentDivision}, ${values.permanentDistrict}, ${values.permanentUpazila}, ${values.permanentUnion}, ${values.permanentWard}, ${values.permanentAddress}`], ['বর্তমান ঠিকানা', `${values.currentCountry}, ${values.currentDivision}, ${values.currentDistrict}, ${values.currentUpazila}, ${values.currentUnion}, ${values.currentWard}, ${values.currentAddress}`], ['আবেদনকারীর নাম', values.applicantName], ['মোবাইল', values.mobile], ['সংযুক্তি', attachments.map((file) => `${file.category}: ${file.name}`).join(', ')], ['Application ID', values.applicationId],
    ]
    const safe = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
    const printWindow = window.open('', '_blank')
    if (!printWindow) { window.print(); return }
    printWindow.document.write(`<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>${safe(service)} · আবেদন কপি</title><style>body{font-family:Arial,sans-serif;color:#1d332a;padding:28px;line-height:1.65}h1{font-size:22px}p{color:#63736a}table{width:100%;border-collapse:collapse}td{border:1px solid #dbe5df;padding:8px;vertical-align:top}td:first-child{width:34%;font-weight:bold;background:#f5f8f6}@media print{body{padding:0}}</style></head><body><h1>${safe(service)} — আবেদন কপি</h1><p>এটি আপনার পূরণ করা তথ্যের কপি; সরকারি পোর্টালে জমা দেওয়ার প্রমাণ নয়। মূল পোর্টালে জমা সম্পন্ন করুন।</p><table>${rows.map(([key, value]) => `<tr><td>${safe(key)}</td><td>${safe(value || '—')}</td></tr>`).join('')}</table><script>window.onload=()=>window.print()</script></body></html>`)
    printWindow.document.close()
  }

  function nextStep() { if (step < steps.length - 1) setStep((current) => current + 1); else { setApplicationRecorded(true); setCopyState('তথ্য যাচাই করা হয়েছে; সরকারি সাইটে জমা দিতে নিচের বাটন ব্যবহার করুন।') } }
  function changeMode(next: 'smart' | 'official') { setMode(next); if (next === 'official') setCopyState('মূল সাইটে জমা দিলে Application ID এখানে লিখে রাখুন।') }

  return <section className="application-workspace">
    <button className="back-link" onClick={onClose}><ArrowLeft size={16}/> সেবায় ফিরে যান</button>
    <div className="application-heading"><div><div className="eyebrow">অনলাইন সেবা <span>/</span> {portal.label}</div><h1>{service}</h1><p>ফরম পূরণ, PDF কপি তৈরি, অথবা মূল পোর্টালে গিয়ে নিজে আবেদন জমা দিন।</p></div><span className={`draft-indicator ${savedAt ? 'saved' : ''}`}><span/>{savedAt ? `অটো-ড্রাফট সংরক্ষিত · ${savedAt}` : 'অটো-ড্রাফট চালু'}</span></div>
    <div className="application-safety"><ShieldCheck size={17}/><span>গोपনীয়তা: ড্রાફ્ટ এই ব্রাউজার ট্যাবে সংরক্ষিত হয়; সার্ভারে পাঠানো হয় না। সংবেদনশীল তথ্য থাকলে শেয়ার করা ডিভাইসে ফরম পূরণ করবেন না। ফাইল সংযুক্তি শুধু এই সেশনে থাকে।</span></div>
    <div className="application-mode-switch" role="tablist" aria-label="আবেদন মোড"><button role="tab" aria-selected={mode === 'smart'} className={mode === 'smart' ? 'active' : ''} onClick={() => changeMode('smart')}><span className="mode-number">১</span><span><b>ইন-অ্যাপ স্মার্ট ফরম</b><small>অটো-ড্রাফট · PDF কপি · এডিট</small></span></button><button role="tab" aria-selected={mode === 'official'} className={mode === 'official' ? 'active' : ''} onClick={() => changeMode('official')}><span className="mode-number">২</span><span><b>মূল ওয়েবসাইট / পপআপ</b><small>{portal.url.replace('https://', '')}</small></span></button></div>
    {mode === 'smart' ? <>
      <div className="application-stepper" aria-label="ফরমের ধাপ">{steps.map((label, index) => <div className={`application-step ${step === index ? 'current' : step > index ? 'complete' : ''}`} key={label}><span>{step > index ? <Check size={14}/> : `0${index + 1}`}</span><b>{label}</b></div>)}</div>
      <div className="application-progress"><span style={{ width: `${progress}%` }}/></div>
      <div className="application-form-card"><div className="application-card-head"><div><span className="eyebrow">ধাপ {step + 1} / {steps.length}</span><h2>{steps[step]}</h2><p>{step === 0 ? 'নিবন্ধনাধীন ব্যক্তির জন্ম নিবন্ধনের মূল তথ্য দিন।' : step === 1 ? 'জন্মস্থান ও স্থায়ী ঠিকানার তথ্য লিখুন।' : step === 2 ? 'পিতা ও মাতার নাম এবং BRN/NID লিখুন।' : 'আবেদনকারী, বর্তমান ঠিকানা ও প্রয়োজনীয় সংযুক্তি দিন।'}</p></div><FileCheck2 size={22}/></div>
        {step === 0 && <div className="application-fields"><label>{isDeathRegistration ? 'মৃত ব্যক্তির নাম (বাংলা)' : 'নিবন্ধনাধীন ব্যক্তির নাম (বাংলা)'}<input autoComplete="off" value={values.personBn} onChange={(event) => updateValue('personBn', event.target.value)} placeholder="বাংলায় পূর্ণ নাম"/></label><label>নাম (English)<input autoComplete="off" value={values.personEn} onChange={(event) => updateValue('personEn', event.target.value)} placeholder="Full name in English"/></label><label>{isDeathRegistration ? 'মৃত্যুর তারিখ' : 'জন্ম তারিখ'}<input type="date" value={values.birthDate} onChange={(event) => updateValue('birthDate', event.target.value)}/></label><label>লিঙ্গ<select value={values.sex} onChange={(event) => updateValue('sex', event.target.value)}><option value="">নির্বাচন করুন</option><option>পুরুষ</option><option>মহিলা</option><option>অন্যান্য</option></select></label>{isDeathRegistration && <label>মৃত্যুর স্থান<input value={values.deathPlace} onChange={(event) => updateValue('deathPlace', event.target.value)} placeholder="মৃত্যুর স্থান / চিকিৎসা প্রতিষ্ঠান"/></label>}</div>}
        {step === 1 && <div className="registration-address-step"><fieldset className="application-location-options"><legend>ঠিকানা নির্বাচন</legend><div>{['জন্মস্থান', 'স্থায়ী ঠিকানা', 'বর্তমান ঠিকানা'].map((type) => <label key={type}><input type="checkbox" checked={values.addressTypes.includes(type)} onChange={(event) => updateValue('addressTypes', event.target.checked ? [...values.addressTypes, type] : values.addressTypes.filter((item) => item !== type))}/><span>✓</span>{type}</label>)}<label><input type="checkbox" checked={values.embassyBirth} onChange={(event) => updateValue('embassyBirth', event.target.checked)}/><span>✓</span>আপনি যদি বাংলাদেশ দূতাবাসে জন্ম নিবন্ধন আবেদন করতে চান, তবে এটি নির্বাচন করুন</label></div></fieldset><AddressCascade title={isDeathRegistration ? 'মৃত্যুস্থান' : 'জন্মস্থান'} prefix="birthplace" values={values} onChange={updateMany}/><AddressCascade title="স্থায়ী ঠিকানা" prefix="permanent" values={values} onChange={updateMany}/><label className="application-address-detail">স্থায়ী ঠিকানার বিস্তারিত<input value={values.permanentAddress} onChange={(event) => updateValue('permanentAddress', event.target.value)} placeholder="গ্রাম, বাড়ি / সড়ক, ডাকঘর"/></label></div>}
        {step === 2 && <div className="application-parents-grid">{(['father', 'mother'] as const).map((parent) => <fieldset className="application-parent" key={parent}><legend>{parent === 'father' ? 'পিতার তথ্য' : 'মাতার তথ্য'}</legend><label>নাম (বাংলা)<input autoComplete="off" value={values[`${parent}Bn`]} onChange={(event) => updateValue(`${parent}Bn`, event.target.value)} placeholder="বাংলায় নাম"/></label><label>নাম (English)<input autoComplete="off" value={values[`${parent}En`]} onChange={(event) => updateValue(`${parent}En`, event.target.value)} placeholder="Name in English"/></label><label>জন্ম নিবন্ধন নম্বর (BRN)<input inputMode="numeric" autoComplete="off" value={values[`${parent}Brn`]} onChange={(event) => updateValue(`${parent}Brn`, event.target.value)} placeholder="১৭ সংখ্যার BRN"/></label><label>জাতীয় পরিচয়পত্র নম্বর (NID)<input inputMode="numeric" autoComplete="off" value={values[`${parent}Nid`]} onChange={(event) => updateValue(`${parent}Nid`, event.target.value)} placeholder="NID নম্বর"/></label></fieldset>)}</div>}
        {step === 3 && <><AddressCascade title="বর্তমান ঠিকানা" prefix="current" values={values} onChange={updateMany}/><label className="application-address-detail">বর্তমান ঠিকানার বিস্তারিত<input value={values.currentAddress} onChange={(event) => updateValue('currentAddress', event.target.value)} placeholder="বাড়ি / সড়ক, গ্রাম, ডাকঘর"/></label><div className="application-fields"><label>আবেদনকারীর নাম<input value={values.applicantName} onChange={(event) => updateValue('applicantName', event.target.value)} placeholder="আবেদনকারীর পূর্ণ নাম"/></label><label>আবেদনকারীর মোবাইল<input inputMode="tel" autoComplete="tel" value={values.mobile} onChange={(event) => updateValue('mobile', event.target.value)} placeholder="01XXXXXXXXX"/></label><label className="application-field-full">ডকুমেন্ট আপলোড — যে নতুন ও তথ্য সংশোধনের তার প্রমাণ হিসেবে প্রাসঙ্গিক কাগজ আপলোড করুন<select value={selectedDocumentType} onChange={(event) => setSelectedDocumentType(event.target.value)}>{documentTypes.map((type) => <option key={type}>{type}</option>)}</select><span className="attachment-picker"><Upload size={16}/><span>প্রমাণপত্র নির্বাচন করুন<small>PDF, ছবি বা নথি · ৮টি পর্যন্ত · প্রতিটি ১০ MB-এর মধ্যে</small></span><input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx" onChange={handleAttachmentChange}/></span></label></div>{attachments.length > 0 && <div className="application-file-list" aria-label="নির্বাচিত নথিপত্র">{attachments.map((file) => <article className="application-file-item" key={file.id}>{file.type.startsWith('image/') ? <a href={file.url} target="_blank" rel="noreferrer" aria-label={`${file.name} preview`}><img src={file.url} alt={`${file.name} প্রিভিউ`}/></a> : <a href={file.url} target="_blank" rel="noreferrer" className="application-file-preview"><FileCheck2 size={18}/><span>প্রিভিউ</span></a>}<span><b>{file.name}</b><small>{file.category}</small></span><button type="button" onClick={() => removeAttachment(file.id)} aria-label={`${file.name} সরান`}>সরান</button></article>)}</div>}<label className="application-id-field">মূল সাইটে জমা দেওয়ার পর Application ID এখানে লিখুন<input value={values.applicationId} onChange={(event) => updateValue('applicationId', event.target.value)} placeholder="যেমন: BRN / Application ID"/></label></>}
        {copyState && <div className="application-status" role="status"><Check size={15}/>{copyState}</div>}
        <div className="application-form-actions"><button className="secondary-button" onClick={downloadCopy}><Download size={15}/> PDF আবেদন কপি</button><div>{step > 0 && <button className="secondary-button" onClick={() => setStep((current) => Math.max(0, current - 1))}>পেছনে</button>}{step < steps.length - 1 ? <button className="primary-button" onClick={nextStep}>পরবর্তী ধাপ <ArrowRight size={15}/></button> : <><button className="secondary-button" onClick={() => { setStep(0); setApplicationRecorded(false) }}>এডিট করুন</button><button className="primary-button" onClick={nextStep}><Check size={15}/>{applicationRecorded ? 'আবার যাচাই করুন' : 'তথ্য যাচাই করুন'}</button></>}</div></div>
        {step === steps.length - 1 && <button className="official-submit-button" onClick={copyAndOpen}><Clipboard size={16}/> ফরম ডেটা কপি করে মূল সাইট খুলুন <ExternalLink size={14}/></button>}
      </div>
      <p className="application-privacy-note"><ShieldCheck size={14}/> কোনো আবেদন স্বয়ংক্রিয়ভাবে সরকারি সার্ভারে জমা হয় না। তথ্য যাচাই ও জমা দেওয়ার কাজ মূল সাইটে নিজে সম্পন্ন করুন।</p>
    </> : <div className="official-launch-card"><div className="official-launch-icon"><Globe2 size={24}/></div><span className="eyebrow">সরাসরি মূল ওয়েবসাইট</span><h2>{portal.label}</h2><p>আপনার তৈরি করা ফরমের তথ্য কপি করে মূল সাইটে খুলুন। সেখানে প্রয়োজনীয় সংযুক্তি যোগ করে নিজে আবেদন জমা দিন। সরকারি সাইটের নিরাপত্তার কারণে তা এই পৃষ্ঠায় embed করা হয় না।</p><a className="official-url" href={portal.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={15}/><span>{portal.url}</span></a><button className="official-submit-button" onClick={copyAndOpen}><Clipboard size={16}/> ফরম ডেটা কপি করে মূল সাইট খুলুন <ExternalLink size={14}/></button>{copyState && <div className="application-status" role="status"><Check size={15}/>{copyState}</div>}<label className="application-id-field">সাইট থেকে পাওয়া Application ID এখানে পেস্ট করুন<input value={values.applicationId} onChange={(event) => updateValue('applicationId', event.target.value)} placeholder="Application ID"/></label>{values.applicationId && <div className="application-status"><Check size={15}/>Application ID এই ট্যাবের ড্রাফটে রাখা হয়েছে।</div>}<button className="secondary-button official-back-button" onClick={() => changeMode('smart')}><ArrowLeft size={15}/> ফরমে ফিরে এডিট করুন</button></div>}
    <style jsx global>{`
      .registration-address-step{display:flex;flex-direction:column;gap:13px}.application-location-options,.address-cascade{min-width:0;margin:0;padding:14px;border:1px solid #e0e9e3;border-radius:9px;background:#fbfdfb}.application-location-options legend,.address-cascade legend{padding:0 5px;color:#456253;font-size:11px;font-weight:700}.application-location-options>div{display:flex;flex-wrap:wrap;gap:8px}.application-location-options label{display:flex;align-items:center;gap:6px;max-width:100%;padding:7px 10px;border:1px solid #e1e9e4;border-radius:7px;background:#fff;color:#51685d;font-size:10px}.application-location-options input{accent-color:#087a56}.application-location-options label span{color:#087a56;font-weight:700}.application-location-options label:last-child{flex:1 1 100%;line-height:1.6}.address-cascade .application-fields{grid-template-columns:repeat(3,minmax(0,1fr));margin:0}.address-cascade-note{display:block;margin-top:8px;color:#7b8a81;font-size:9px;line-height:1.5}.application-address-detail{display:grid;gap:6px;color:#586b61;font-size:10px}.application-address-detail input{width:100%;min-height:38px;border:1px solid #dfe8e2;border-radius:7px;padding:9px 10px;background:#fff;color:#243a2f;font:inherit;font-size:12px}.application-file-list{display:grid;gap:7px}.application-file-item{display:flex;align-items:center;gap:10px;min-width:0;padding:8px;border:1px solid #e2ebe5;border-radius:8px;background:#fff}.application-file-item>a:first-child{display:grid;place-items:center;flex:none;width:46px;height:46px;border-radius:6px;background:#f0f7f3;color:#087a56;text-decoration:none}.application-file-item img{width:46px;height:46px;object-fit:cover;border-radius:6px}.application-file-preview{font-size:9px}.application-file-item>span{display:grid;gap:3px;flex:1;min-width:0}.application-file-item b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#405d4d;font-size:10px}.application-file-item small{color:#87948d;font-size:9px}.application-file-item button{flex:none;border:1px solid #e5ebe7;border-radius:6px;background:#fff;color:#9d514b;padding:6px 8px;font:inherit;font-size:9px}.application-file-item button:hover{background:#fff4f3}.application-file-item a:focus-visible,.application-file-item button:focus-visible{outline:3px solid #6fb49a;outline-offset:2px}
      @media(max-width:720px){.address-cascade .application-fields{grid-template-columns:1fr}.application-location-options>div{display:grid;grid-template-columns:1fr}.application-file-item{gap:7px}.application-file-item b{max-width:180px}}
    `}</style>
  </section>
}
