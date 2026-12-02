'use client'

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { ArrowLeft, Check, Download, Eye, FileText, Plus, Printer, Trash2, Upload, X } from 'lucide-react'
import { loadLatestProttoyonDraft, saveProttoyonDraft, submitProttoyonApplication } from '@/app/actions/prottoyon'
import { countryOptions, demoLocalities, districtsByDivision, divisions } from '@/components/full-application-form'

type Attachment = { pathname: string; name: string; type: string; size: number }
type Heir = { nameBn: string; nameEn: string; nid: string; mobile: string; birthDate: string; relationship: string; note: string }
type FormState = {
  applicant: Record<string, string>
  present: Record<string, string>
  permanent: Record<string, string>
  deceased: Record<string, string>
  serviceDetails: Record<string, string>
  heirs: Heir[]
}

const blankAddress = { country: 'বাংলাদেশ', division: '', district: '', thana: '', upazila: '', postOffice: '', postCode: '', union: '', ward: '', road: '', holding: '', village: '', ownership: '' }
const blankHeir: Heir = { nameBn: '', nameEn: '', nid: '', mobile: '', birthDate: '', relationship: '', note: '' }
const addressFields: [string, string][] = [
  ['দেশ', 'country'], ['বিভাগ', 'division'], ['জেলা', 'district'], ['থানা', 'thana'], ['উপজেলা', 'upazila'], ['ডাকঘর', 'postOffice'], ['ডাকঘর কোড', 'postCode'], ['ইউনিয়ন', 'union'], ['ওয়ার্ড নং', 'ward'], ['রোড / ব্লক / সেক্টর', 'road'], ['হোল্ডিং নম্বর', 'holding'], ['গ্রাম / বাড়ী', 'village'],
]
const applicantFields: [string, string, string?][] = [
  ['নাম (বাংলা)', 'nameBn', 'text'], ['নাম (English)', 'nameEn', 'text'], ['পিতার নাম (বাংলা)', 'fatherBn', 'text'], ['পিতার নাম (English)', 'fatherEn', 'text'], ['মাতার নাম (বাংলা)', 'motherBn', 'text'], ['মাতার নাম (English)', 'motherEn', 'text'], ['মোবাইল নম্বর', 'mobile', 'tel'], ['জাতীয় পরিচয়পত্র নং (NID)', 'nid', 'text'], ['জন্ম তারিখ', 'birthDate', 'date'],
]
const inheritanceServices = ['উত্তরাধিকার সনদ', 'ওয়ারিশ সনদ', 'পারিবারিক সনদ']
const serviceFields: Record<string, [string, string, string?][]> = {
  'ট্রেড লাইসেন্স': [['ব্যবসা প্রতিষ্ঠানের নাম', 'businessName'], ['ব্যবসার ধরন', 'businessType'], ['ব্যবসা প্রতিষ্ঠানের ঠিকানা', 'businessAddress'], ['বার্ষিক লেনদেন (টাকা)', 'annualTurnover', 'number']],
  'আয়ের সনদ': [['বার্ষিক আয় (টাকা)', 'annualIncome', 'number'], ['আয়ের উৎস', 'incomeSource']],
  'বার্ষিক আয়ের সনদ': [['বার্ষিক আয় (টাকা)', 'annualIncome', 'number'], ['আয়ের উৎস', 'incomeSource']],
  'মাসিক আয়ের সনদ': [['মাসিক আয় (টাকা)', 'monthlyIncome', 'number'], ['আয়ের উৎস', 'incomeSource']],
  'হোল্ডিং ট্যাক্স সনদ': [['হোল্ডিং নম্বর', 'holdingNumber'], ['মালিকের নাম', 'ownerName'], ['কর অর্থবছর', 'taxYear'], ['পরিশোধিত কর (টাকা)', 'taxPaid', 'number']],
  'চারিত্রিক সনদ': [['পেশা', 'occupation'], ['আবেদনের কারণ', 'purpose']],
  'নাগরিকত্ব সনদ': [['জাতীয়তা', 'nationality'], ['আবেদনের কারণ', 'purpose']],
  'জাতীয়তা সনদ': [['জাতীয়তা', 'nationality'], ['আবেদনের কারণ', 'purpose']],
  'বেকারত্ব সনদ': [['সর্বশেষ পেশা', 'occupation'], ['আবেদনের কারণ', 'purpose']],
  'অবিবাহিত সনদ': [['বৈবাহিক অবস্থা', 'maritalStatus'], ['আবেদনের কারণ', 'purpose']],
  'জীবিত ব্যক্তির প্রত্যয়ন': [['প্রত্যয়নের কারণ', 'purpose'], ['যাচাইয়ের ঠিকানা', 'verificationAddress']],
  'মৃত্যু প্রত্যয়ন': [['মৃত ব্যক্তির নাম', 'deceasedName'], ['মৃত্যুর তারিখ', 'dateOfDeath', 'date'], ['মৃত্যুর স্থান', 'placeOfDeath'], ['মৃত্যুর কারণ', 'causeOfDeath']],
  'পাসপোর্ট প্রদানের প্রত্যয়ন': [['পাসপোর্ট নম্বর (যদি থাকে)', 'passportNumber'], ['আবেদনের কারণ', 'purpose']],
  'স্থায়ী বাসিন্দা সনদ': [['কত বছর ধরে বসবাস করছেন', 'yearsResident', 'number'], ['আবেদনের কারণ', 'purpose']],
  'প্রতিবন্ধী সনদ': [['প্রতিবন্ধিতার ধরন', 'disabilityType'], ['প্রতিবন্ধী পরিচয়পত্র নম্বর (যদি থাকে)', 'disabilityId']],
  'বিধবা প্রত্যয়ন': [['স্বামীর মৃত্যুর তারিখ', 'dateOfDeath', 'date'], ['আবেদনের কারণ', 'purpose']],
  'ভূমিহীন সনদ': [['জমির পরিমাণ (শতাংশ)', 'landArea', 'number'], ['আবেদনের কারণ', 'purpose']],
  'কৃষি প্রত্যয়ন': [['জমির পরিমাণ (শতাংশ)', 'landArea', 'number'], ['ফসল / কৃষিপণ্য', 'cropType']],
  'প্রিমিসেস লাইসেন্স': [['প্রতিষ্ঠানের নাম', 'businessName'], ['প্রতিষ্ঠানের ধরন', 'businessType'], ['প্রতিষ্ঠানের ঠিকানা', 'businessAddress']],
  'যানবাহন লাইসেন্স': [['যানবাহনের ধরন', 'vehicleType'], ['নিবন্ধন নম্বর', 'vehicleNumber'], ['লাইসেন্সের কারণ', 'purpose']],
  'ক্ষমতা অর্পণ প্রত্যয়ন': [['ক্ষমতা প্রদানকারীর নাম', 'principalName'], ['ক্ষমতা প্রাপ্ত ব্যক্তির নাম', 'representativeName'], ['সম্পর্ক', 'relationship'], ['অর্পিত ক্ষমতার বিবরণ', 'authorityScope']],
  'নতুন বিদ্যুৎ সংযোগের প্রত্যয়ন': [['মিটার / সংযোগের ধরন', 'connectionType'], ['সংযোগের ঠিকানা', 'businessAddress'], ['হোল্ডিং নম্বর', 'holdingNumber'], ['মালিকের নাম', 'ownerName']],
  'রোহিঙ্গা নয় প্রত্যয়ন': [['জন্মস্থান', 'birthPlace'], ['জাতীয়তা', 'nationality'], ['পরিচয় যাচাইয়ের বিবরণ', 'verificationDetails']],
  'ভোটার তথ্য যাচাই-বাছাই প্রত্যয়ন': [['ভোটার আইডি / NID নম্বর', 'voterId'], ['ভোটার এলাকার নাম', 'voterArea'], ['যাচাইয়ের কারণ', 'purpose']],
  'নতুন ভোটার প্রত্যয়ন': [['জন্মস্থান', 'birthPlace'], ['ভোটার এলাকার নাম', 'voterArea'], ['আবেদনের কারণ', 'purpose']],
  'ভোটার তালিকা বাদ পড়ায় অন্তর্ভুক্তির প্রত্যয়ন': [['ভোটার এলাকার নাম', 'voterArea'], ['বাদ পড়ার কারণ', 'exclusionReason'], ['পূর্ববর্তী ভোটার নম্বর (যদি থাকে)', 'voterId']],
  'ভোটার এলাকা স্থানান্তর প্রত্যয়ন': [['বর্তমান ভোটার এলাকার নাম', 'currentVoterArea'], ['নতুন ভোটার এলাকার নাম', 'voterArea'], ['স্থানান্তরের কারণ', 'purpose']],
  'জাতীয় পরিচয় তথ্য সংশোধন প্রত্যয়ন': [['সংশোধনযোগ্য তথ্য', 'correctionField'], ['বর্তমান তথ্য', 'currentValue'], ['সঠিক তথ্য', 'correctedValue']],
  'পুনঃবিবাহ সনদ': [['স্বামী / স্ত্রীর নাম', 'spouseName'], ['পূর্বের বৈবাহিক অবস্থা', 'previousMaritalStatus'], ['আবেদনের কারণ', 'purpose']],
  'পুনঃবিবাহ না হওয়ার প্রত্যয়ন': [['স্বামী / স্ত্রীর নাম', 'spouseName'], ['মৃত্যু / বিবাহবিচ্ছেদের তারিখ', 'dateOfDeath', 'date'], ['আবেদনের কারণ', 'purpose']],
  'বিবাহিত প্রত্যয়ন': [['স্বামী / স্ত্রীর নাম (বাংলা)', 'spouseName'], ['স্বামী / স্ত্রীর নাম (English)', 'spouseNameEn'], ['বিবাহের তারিখ', 'marriageDate', 'date']],
  'যৌতুকবিহীন বিবাহ প্রত্যয়ন': [['স্বামী / স্ত্রীর নাম', 'spouseName'], ['বিবাহের তারিখ', 'marriageDate', 'date'], ['বিবাহের স্থান', 'marriagePlace']],
  'অবিবাহিত অবস্থায় মৃত্যু সনদ': [['মৃত ব্যক্তির নাম', 'deceasedName'], ['মৃত্যুর তারিখ', 'dateOfDeath', 'date'], ['মৃত্যুর স্থান', 'placeOfDeath']],
  'পেশাগত সনদ': [['পেশা', 'occupation'], ['প্রতিষ্ঠানের নাম', 'businessName'], ['কর্মস্থলের ঠিকানা', 'businessAddress']],
  'সম্প্রদায় সনদ': [['সম্প্রদায়ের নাম', 'communityName'], ['পিতামাতার সম্প্রদায়', 'parentCommunity'], ['আবেদনের কারণ', 'purpose']],
  'অভিভাবক সম্মতি সনদ': [['অভিভাবকের নাম', 'guardianName'], ['অভিভাবকের NID', 'guardianNid'], ['সম্মতির বিবরণ', 'consentDetails']],
  'মুক্তিযোদ্ধা প্রত্যয়ন': [['মুক্তিযোদ্ধার নাম', 'freedomFighterName'], ['গেজেট / সনদ নম্বর', 'gazetteNumber'], ['সম্পর্ক (আবেদনকারী হলে)', 'relationship']],
  'এতিম সনদ': [['পিতার নাম', 'fatherBn'], ['মাতার নাম', 'motherBn'], ['অভিভাবকের নাম', 'guardianName']],
  'আর্থিক স্বচ্ছলতার সনদ': [['বার্ষিক আয় (টাকা)', 'annualIncome', 'number'], ['আয়ের উৎস', 'incomeSource'], ['সম্পদের বিবরণ', 'assetDetails']],
  'আর্থিক অস্বচ্ছলতার সনদ': [['বার্ষিক আয় (টাকা)', 'annualIncome', 'number'], ['আয়ের উৎস', 'incomeSource'], ['আর্থিক অসচ্ছলতার কারণ', 'purpose']],
  'নিঃসন্তান প্রত্যয়ন': [['স্বামী / স্ত্রীর নাম', 'spouseName'], ['বিয়ের তারিখ', 'marriageDate', 'date'], ['প্রত্যয়নের কারণ', 'purpose']],
  'অনাপত্তি সনদ': [['যে বিষয়ে অনাপত্তি চাওয়া হচ্ছে', 'noObjectionSubject'], ['সংশ্লিষ্ট প্রতিষ্ঠানের নাম', 'businessName'], ['বিবরণ', 'purpose']],
  'একই ব্যক্তির প্রত্যয়ন': [['পরিচয়পত্রে প্রথম নাম', 'identityNameOne'], ['পরিচয়পত্রে দ্বিতীয় নাম', 'identityNameTwo'], ['পরিচয়পত্র / রেফারেন্স নম্বর', 'identityReference']],
  'উপজাতি সনদ': [['জাতিগোষ্ঠীর নাম', 'ethnicGroup'], ['পিতার জাতিগোষ্ঠী', 'fatherCommunity'], ['মাতার জাতিগোষ্ঠী', 'motherCommunity']],
  'বিবিধ সনদ': [['সনদের উদ্দেশ্য', 'purpose'], ['প্রয়োজনীয় বিবরণ', 'additionalDetails']],
}
const relations = ['পুত্র', 'কন্যা', 'স্ত্রী', 'স্বামী', 'নাতনী', 'নাতি', 'পিতা', 'মাতা', 'ভাই', 'বোন', 'অন্যান্য']
const bloodGroups = ['A+', 'A−', 'B+', 'B−', 'O+', 'O−', 'AB+', 'AB−']
const religions = ['ইসলাম', 'হিন্দু', 'বৌদ্ধ', 'খ্রিষ্টান', 'অন্যান্য']
const inputClass = 'certificate-input'

function fieldValue(state: FormState, group: keyof FormState, key: string) {
  const value = state[group]
  return typeof value === 'object' && !Array.isArray(value) ? String((value as Record<string, string>)[key] ?? '') : ''
}

function ageFrom(date: string) {
  if (!date) return '—'
  const birth = new Date(`${date}T00:00:00`)
  if (Number.isNaN(birth.getTime()) || birth > new Date()) return '—'
  const now = new Date()
  let years = now.getFullYear() - birth.getFullYear()
  let months = now.getMonth() - birth.getMonth()
  if (now.getDate() < birth.getDate()) months -= 1
  if (months < 0) { years -= 1; months += 12 }
  return `${years.toLocaleString('bn-BD')} বছর ${months.toLocaleString('bn-BD')} মাস`
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)
}

export function ProttoyonApplicationForm({ service, council, address, email, website, councilLogo, onClose, notify }: {
  service: string; council: string; address: string; email: string; website: string; councilLogo: string; onClose: () => void; notify: (message: string) => void
}) {
  const [form, setForm] = useState<FormState>({ applicant: { language: 'বাংলা' }, present: blankAddress, permanent: { ...blankAddress }, deceased: {}, serviceDetails: {}, heirs: [{ ...blankHeir }] })
  const [sameAddress, setSameAddress] = useState(false)
  const [addressTypes, setAddressTypes] = useState(['জন্মস্থান', 'স্থায়ী ঠিকানা', 'বর্তমান ঠিকানা'])
  const [embassyBirth, setEmbassyBirth] = useState(false)
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [uploading, setUploading] = useState(false)
  const [submitted, setSubmitted] = useState<{ applicationId: string; createdAt: string } | null>(null)
  const [draftId, setDraftId] = useState<string | null>(null)
  const [draftStatus, setDraftStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [busy, setBusy] = useState(false)
  const draftIdRef = useRef<string | null>(null)
  const lastSavedDraftRef = useRef('')
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve())
  const [watermark, setWatermark] = useState(true)
  const [logoUrl, setLogoUrl] = useState('')
  const [templateCouncil, setTemplateCouncil] = useState(council)
  const [templateAddress, setTemplateAddress] = useState(address)
  const [templateEmail, setTemplateEmail] = useState(email)
  const [templateWebsite, setTemplateWebsite] = useState(website)
  const usesHeirs = inheritanceServices.includes(service)
  const fields = serviceFields[service] ?? [['আবেদনের কারণ / প্রয়োজনীয় বিবরণ', 'purpose'], ['অতিরিক্ত তথ্য', 'additionalDetails']]
  const completedCount = useMemo(() => Object.values(form.applicant).filter(Boolean).length, [form.applicant])

  useEffect(() => {
    if (submitted) return
    const payload = { applicant: form.applicant, present: form.present, permanent: form.permanent, deceased: form.deceased, serviceDetails: form.serviceDetails, heirs: form.heirs, sameAddress }
    const fingerprint = JSON.stringify({ payload, attachments })
    if (fingerprint === lastSavedDraftRef.current) return
    const timeout = window.setTimeout(() => {
      setDraftStatus('saving')
      const saveTask = saveQueueRef.current.then(async () => {
        const result = await saveProttoyonDraft({ applicationId: draftIdRef.current ?? undefined, service, payload, attachments })
        draftIdRef.current = result.applicationId
        lastSavedDraftRef.current = fingerprint
        setDraftId(result.applicationId)
        setDraftStatus('saved')
      })
      saveQueueRef.current = saveTask.then(() => undefined, () => { setDraftStatus('error') })
    }, 800)
    return () => window.clearTimeout(timeout)
  }, [form, sameAddress, addressTypes, embassyBirth, attachments, service, submitted])

  async function loadSavedDraft() {
    try {
      await saveQueueRef.current
      const saved = await loadLatestProttoyonDraft(service)
      if (!saved) { notify('এই সেবার জন্য কোনো সংরক্ষিত ড্রাফট পাওয়া যায়নি'); return }
      const payload = saved.payload as Partial<FormState> & { sameAddress?: boolean; addressTypes?: string[]; embassyBirth?: boolean }
      const restored: FormState = {
        applicant: { language: 'বাংলা', ...payload.applicant },
        present: { ...blankAddress, ...payload.present },
        permanent: { ...blankAddress, ...payload.permanent },
        deceased: payload.deceased ?? {},
        serviceDetails: payload.serviceDetails ?? {},
        heirs: payload.heirs?.length ? payload.heirs : [{ ...blankHeir }],
      }
      setForm(restored)
      setSameAddress(Boolean(payload.sameAddress))
      setAddressTypes(payload.addressTypes?.length ? payload.addressTypes : ['জন্মস্থান', 'স্থায়ী ঠিকানা', 'বর্তমান ঠিকানা'])
      setEmbassyBirth(Boolean(payload.embassyBirth))
      setAttachments(saved.attachments)
      setDraftId(saved.applicationId)
      draftIdRef.current = saved.applicationId
      lastSavedDraftRef.current = JSON.stringify({ payload: saved.payload, attachments: saved.attachments })
      setDraftStatus('saved')
      notify('সর্বশেষ ড্রাফট পুনরুদ্ধার হয়েছে')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'ড্রাফট লোড করা যায়নি')
    }
  }

  function updateGroup(group: 'applicant' | 'present' | 'permanent' | 'deceased' | 'serviceDetails', key: string, value: string) {
    setForm((current) => {
      const next = { ...current, [group]: { ...current[group], [key]: value } }
      if (group === 'present' && sameAddress) next.permanent = { ...next.present }
      return next
    })
  }

  function updateAddressCascade(group: 'present' | 'permanent', key: string, value: string) {
    const descendants: Record<string, string[]> = { country: ['division', 'district', 'thana', 'upazila', 'union', 'ward'], division: ['district', 'thana', 'upazila', 'union', 'ward'], district: ['thana', 'upazila', 'union', 'ward'], thana: ['upazila', 'union', 'ward'], upazila: ['union', 'ward'], union: ['ward'] }
    setForm((current) => {
      const nextAddress = { ...current[group], [key]: value }
      descendants[key]?.forEach((field) => { nextAddress[field] = '' })
      const next = { ...current, [group]: nextAddress }
      if (group === 'present' && sameAddress) next.permanent = { ...nextAddress }
      return next
    })
  }

  function updateHeir(index: number, key: keyof Heir, value: string) {
    setForm((current) => ({ ...current, heirs: current.heirs.map((heir, row) => row === index ? { ...heir, [key]: value } : heir) }))
  }

  async function uploadFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    if (!files.length) return
    if (attachments.length + files.length > 8) { notify('সর্বোচ্চ ৮টি ফাইল সংযুক্ত করা যাবে'); event.target.value = ''; return }
    setUploading(true)
    try {
      const uploaded: Attachment[] = []
      for (const file of files) {
        const data = new FormData()
        data.append('file', file)
        const response = await fetch('/api/prottoyon/upload', { method: 'POST', body: data })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || 'ফাইল আপলোড ব্যর্থ')
        uploaded.push(result.attachment as Attachment)
      }
      setAttachments((current) => [...current, ...uploaded])
      notify(`${uploaded.length.toLocaleString('bn-BD')}টি ফাইল নিরাপদে সংযুক্ত হয়েছে`)
    } catch (error) {
      notify(error instanceof Error ? error.message : 'ফাইল আপলোড করা যায়নি')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  async function submit() {
    const applicantNameBn = String(form.applicant.nameBn ?? '').trim()
    const applicantMobile = String(form.applicant.mobile ?? '').trim()
    if (!applicantNameBn || !applicantMobile) {
      notify('আবেদনকারীর বাংলা নাম ও মোবাইল নম্বর পূরণ করুন')
      document.getElementById(!applicantNameBn ? 'prottoyon-name-bn' : 'prottoyon-mobile')?.focus()
      return
    }
    if (usesHeirs && form.heirs.every((heir) => !String(heir.nameBn ?? '').trim())) { notify('অন্তত একজন উত্তরাধিকারীর নাম যোগ করুন'); return }
    setBusy(true)
    try {
      await saveQueueRef.current
    const payload = { applicant: form.applicant, present: form.present, permanent: form.permanent, deceased: form.deceased, serviceDetails: form.serviceDetails, heirs: form.heirs, sameAddress, addressTypes, embassyBirth }

      const result = await submitProttoyonApplication({ applicationId: draftIdRef.current ?? undefined, service, payload, attachments })
      setSubmitted(result)
      setDraftStatus('saved')
      notify('আবেদন কপি তৈরি হয়েছে। এটি কোনো সরকারি দপ্তরে জমা হয়নি।')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'আবেদন সংরক্ষণ করা যায়নি')
    } finally {
      setBusy(false)
    }
  }

  function renderFields(items: [string, string, string?][], group: 'applicant' | 'deceased' | 'serviceDetails') {
    return <div className="certificate-fields">{items.map(([label, key, type = 'text']) => <label key={key}>{label}<input id={group === 'applicant' && key === 'nameBn' ? 'prottoyon-name-bn' : group === 'applicant' && key === 'mobile' ? 'prottoyon-mobile' : undefined} className={inputClass} type={type} inputMode={type === 'tel' ? 'tel' : undefined} value={fieldValue(form, group, key)} onChange={(event) => updateGroup(group, key, event.target.value)} required={group === 'applicant' && ['nameBn', 'mobile'].includes(key)} /></label>)}</div>
  }

  function renderAddress(group: 'present' | 'permanent', title: string) {
    const selectedCountry = fieldValue(form, group, 'country')
    const selectedDivision = fieldValue(form, group, 'division')
    const selectedDistrict = fieldValue(form, group, 'district')
    const disabled = group === 'permanent' && sameAddress
    const cascades = new Set(['country', 'division', 'district', 'thana', 'upazila', 'union', 'ward'])
    const localityOptions = demoLocalities
    return <fieldset className="certificate-section-inner"><legend>{title}</legend><div className="certificate-fields address-fields">
      <label>দেশ<select className={inputClass} value={selectedCountry} onChange={(event) => updateAddressCascade(group, 'country', event.target.value)} disabled={disabled}>{countryOptions.map(([code, name]) => <option key={code} value={code === 'BD' ? 'বাংলাদেশ' : name}>{name}</option>)}</select></label>
      <label>বিভাগ<select className={inputClass} value={selectedDivision} onChange={(event) => updateAddressCascade(group, 'division', event.target.value)} disabled={disabled || selectedCountry !== 'বাংলাদেশ'}><option value="">বিভাগ নির্বাচন করুন</option>{divisions.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>জেলা<select className={inputClass} value={selectedDistrict} onChange={(event) => updateAddressCascade(group, 'district', event.target.value)} disabled={disabled || !selectedDivision || selectedCountry !== 'বাংলাদেশ'}><option value="">জেলা নির্বাচন করুন</option>{(districtsByDivision[selectedDivision] ?? []).map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>থানা<select className={inputClass} value={fieldValue(form, group, 'thana')} onChange={(event) => updateAddressCascade(group, 'thana', event.target.value)} disabled={disabled || !selectedDistrict || selectedCountry !== 'বাংলাদেশ'}><option value="">থানা নির্বাচন করুন</option>{localityOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>উপজেলা<select className={inputClass} value={fieldValue(form, group, 'upazila')} onChange={(event) => updateAddressCascade(group, 'upazila', event.target.value)} disabled={disabled || !selectedDistrict || selectedCountry !== 'বাংলাদেশ'}><option value="">উপজেলা নির্বাচন করুন</option>{localityOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>ইউনিয়ন<select className={inputClass} value={fieldValue(form, group, 'union')} onChange={(event) => updateAddressCascade(group, 'union', event.target.value)} disabled={disabled || !fieldValue(form, group, 'upazila') || selectedCountry !== 'বাংলাদেশ'}><option value="">ইউনিয়ন নির্বাচন করুন</option>{localityOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>ওয়ার্ড নং<select className={inputClass} value={fieldValue(form, group, 'ward')} onChange={(event) => updateAddressCascade(group, 'ward', event.target.value)} disabled={disabled || !fieldValue(form, group, 'union') || selectedCountry !== 'বাংলাদেশ'}><option value="">ওয়ার্ড নির্বাচন করুন</option>{Array.from({ length: 9 }, (_, index) => String(index + 1)).map((item) => <option key={item}>{item}</option>)}</select></label>
      {addressFields.filter(([, key]) => !cascades.has(key)).map(([label, key]) => <label key={key}>{label}<input className={inputClass} value={fieldValue(form, group, key)} onChange={(event) => updateGroup(group, key, event.target.value)} readOnly={disabled}/></label>)}
      <label>মালিকানার ধরন<select className={inputClass} value={fieldValue(form, group, 'ownership')} onChange={(event) => updateGroup(group, 'ownership', event.target.value)} disabled={disabled}><option value="">নির্বাচন করুন</option><option>বাড়ির মালিক</option><option>ভাড়াটিয়া</option></select></label>
    </div><small className="address-cascade-note">বাংলাদেশের উপজেলা ও ইউনিয়ন তালিকা এখানে ডেমো বিকল্প হিসেবে দেখানো হচ্ছে।</small></fieldset>
  }

  function summaryRows() {
    const values: [string, string][] = [
      ['আবেদনের পরিচিতি', ''],
      ['আবেদন আইডি', submitted?.applicationId ?? '—'],
      ['আবেদনের তারিখ', submitted ? new Date(submitted.createdAt).toLocaleString('bn-BD') : '—'],
      ['আবেদনকারী সেবা', service],
      ['পরিষদ / কর্তৃপক্ষ', templateCouncil],
      ['আবেদনের অবস্থা', submitted ? 'ডেমো আবেদন সংরক্ষিত' : 'ড্রাফট'],
      ['অনুমোদন / ইস্যু তারিখ', 'প্রযোজ্য নয় · ডেমো'],
      ['ঠিকানা নির্বাচন', `${addressTypes.join(', ')}${embassyBirth ? ' · বাংলাদেশ দূতাবাসে আবেদন' : ''}`],
    ]
    const addGroup = (title: string, group: Record<string, string>, labels: Record<string, string>) => {
      values.push([title, ''])
      Object.entries(group).forEach(([key, value]) => { if (value) values.push([labels[key] ?? key, value]) })
    }
    addGroup('আবেদনকারীর তথ্য', form.applicant, Object.fromEntries(applicantFields.map(([label, key]) => [key, label]).concat([['লিঙ্গ', 'gender'], ['রক্তের গ্রুপ', 'bloodGroup'], ['ধর্ম', 'religion'], ['ভাষা', 'language']])))
    addGroup('বর্তমান ঠিকানা', form.present, Object.fromEntries(addressFields.map(([label, key]) => [key, label]).concat([['ownership', 'মালিকানার ধরন']])))
    addGroup('স্থায়ী ঠিকানা', form.permanent, Object.fromEntries(addressFields.map(([label, key]) => [key, label]).concat([['ownership', 'মালিকানার ধরন']])))
    if (usesHeirs) addGroup('মূল / মৃত ব্যক্তির তথ্য', form.deceased, { nameBn: 'নাম (বাংলা)', nameEn: 'নাম (English)', fatherSpouseBn: 'পিতা / স্বামীর নাম (বাংলা)', fatherSpouseEn: 'পিতা / স্বামীর নাম (English)', motherBn: 'মাতার নাম (বাংলা)', motherEn: 'মাতার নাম (English)' })
    addGroup('সনদ-ভিত্তিক বিবরণ', form.serviceDetails, Object.fromEntries(fields.map(([label, key]) => [key, label])))
    if (attachments.length) {
      values.push(['সংযুক্ত নথিপত্র', ''])
      attachments.forEach((file, index) => values.push([`সংযুক্তি ${index + 1}`, file.name]))
    }
    return values
  }

  function printDocument(kind: 'application' | 'certificate') {
    const rows = summaryRows().map(([label, value]) => `<tr class="${value ? '' : 'group'}"><th>${escapeHtml(label)}</th><td>${escapeHtml(value || '')}</td></tr>`).join('')
    const heirRows = form.heirs.map((heir, index) => `<tr><td>${(index + 1).toLocaleString('bn-BD')}</td><td>${escapeHtml(heir.nameBn)}<br>${escapeHtml(heir.nameEn)}</td><td>${escapeHtml(heir.nid)}<br>${escapeHtml(heir.mobile)}</td><td>${escapeHtml(heir.birthDate)}<br>${escapeHtml(ageFrom(heir.birthDate))}</td><td>${escapeHtml(heir.relationship)}</td><td>${escapeHtml(heir.note)}</td></tr>`).join('')
    const isCertificate = kind === 'certificate'
    const title = isCertificate ? `${service} · নমুনা সনদ` : `${service} · আবেদন কপি`
    const watermarkText = isCertificate && watermark ? '<div class="watermark">নমুনা · সরকারি সনদ নয়</div>' : ''
    const logo = (logoUrl || councilLogo) ? `<img class="logo" src="${logoUrl || councilLogo}" alt="পরিষদ লোগো">` : ''
    const windowRef = window.open('', '_blank')
    if (!windowRef) { notify('প্রিন্ট উইন্ডো ব্লক হয়েছে। ব্রাউজারে পপ-আপ অনুমতি দিন।'); return }
    windowRef.opener = null
    windowRef.document.write(`<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>@page{size:A4;margin:16mm}body{font-family:Arial,'Noto Sans Bengali',sans-serif;color:#20352d;line-height:1.55}header{text-align:center;border-bottom:2px solid #17815b;padding-bottom:14px;position:relative}.logo{position:absolute;left:0;top:0;width:64px;height:64px;object-fit:contain}h1{font-size:22px;margin:5px}h2{font-size:18px;margin:14px 0}p{margin:3px;color:#53685d}.id{margin-top:9px;font-weight:bold;color:#087a56}table{border-collapse:collapse;width:100%;margin-top:15px;font-size:12px}th,td{border:1px solid #d6e1da;padding:7px;text-align:left;vertical-align:top}th{width:32%;background:#f4f8f5}.group th{background:#e9f3ed;color:#146848}.heirs th{width:auto;background:#e9f3ed}.notice{margin:18px 0;padding:10px 12px;border:1px solid #e3c76a;background:#fff9df;color:#6a5718;font-weight:bold}.watermark{position:fixed;inset:42% 0;text-align:center;transform:rotate(-25deg);font-size:52px;font-weight:bold;color:#d6222220;pointer-events:none}.signatures{display:flex;justify-content:space-between;margin-top:55px}.signatures span{border-top:1px solid #53685d;padding:6px 18px}.actions{margin:18px 0;text-align:right}button{padding:8px 14px;background:#087a56;color:white;border:0;border-radius:5px}@media print{.actions{display:none}}</style></head><body>${watermarkText}<main class="print-sheet"><header>${logo}<h1>${escapeHtml(templateCouncil)}</h1><p>${escapeHtml(templateAddress)}</p><p>${escapeHtml(templateEmail)} · ${escapeHtml(templateWebsite)}</p><div class="id">আবেদন আইডি: ${escapeHtml(submitted?.applicationId ?? '')}</div><p>তারিখ: ${escapeHtml(submitted ? new Date(submitted.createdAt).toLocaleString('bn-BD') : '—')} · অবস্থা: ডেমো</p></header><h2>${escapeHtml(title)}</h2>${isCertificate ? '<div class="notice">এটি কেবল ডেমো প্রিভিউ; কোনো সরকারি কর্তৃপক্ষ কর্তৃক অনুমোদিত বা ইস্যু করা সনদ নয়।</div>' : '<p>এই কপিটি আপনার আবেদনের সারাংশ; কোনো সরকারি দপ্তরে আবেদন জমা দেওয়ার প্রমাণ নয়।</p>'}<table>${rows}</table>${usesHeirs ? `<h2>উত্তরাধিকারীগণের তালিকা</h2><table class="heirs"><thead><tr><th>ক্রম</th><th>নাম বাংলা / English</th><th>NID / মোবাইল</th><th>জন্মতারিখ / বয়স</th><th>সম্পর্ক</th><th>মন্তব্য</th></tr></thead><tbody>${heirRows}</tbody></table>` : ''}<p class="signatures"><span>আবেদনকারীর স্বাক্ষর</span><span>কর্তৃপক্ষের জন্য</span></p><div class="actions"><button onclick="window.print()">PDF সংরক্ষণ / প্রিন্ট</button></div><script>window.onload=()=>window.print()</script></main></body></html>`)
    windowRef.document.close()
  }

  return <section className="prottoyon-form-page">
    <button className="back-link" onClick={onClose}><ArrowLeft size={16}/> সনদ তালিকায় ফিরুন</button>
    <header className="prottoyon-form-heading"><div><div className="eyebrow">প্রত্যয়ন · নাগরিক আবেদন</div><h1>{service} আবেদন ফরম</h1><p>{templateCouncil} · সব তথ্য পূরণ করে আবেদন সারাংশ ও PDF কপি তৈরি করুন</p></div><span className="form-progress-pill"><FileText size={15}/>{completedCount.toLocaleString('bn-BD')}টি তথ্য</span></header>
    <div className="prottoyon-notice"><strong><Check size={16}/> নিরাপদ আবেদন ড্রাফট</strong><span>আপনার সংবেদনশীল তথ্য ব্যক্তিগত অ্যাকাউন্টে সংরক্ষিত থাকবে। এটি ডেমো আবেদন; কোনো সরকারি পোর্টালে স্বয়ংক্রিয়ভাবে জমা হয় না এবং কোনো সনদ অনুমোদন করে না।</span></div>
    <div className="draft-controls" role="status" aria-live="polite"><span>{draftStatus === 'saving' ? 'ড্রাফট সংরক্ষণ হচ্ছে…' : draftStatus === 'saved' ? `অটো-ড্রাফট সংরক্ষিত${draftId ? ` · ${draftId}` : ''}` : draftStatus === 'error' ? 'ড্রাফট সংরক্ষণ ব্যর্থ — পুনরায় চেষ্টা করুন' : 'তথ্য টাইপ করলে অটো-ড্রাফট হবে'}</span><button type="button" onClick={loadSavedDraft} disabled={busy || draftStatus === 'saving' || Boolean(submitted)}>সর্বশেষ ড্রাফট পুনরুদ্ধার</button></div>
    <section className="prottoyon-section"><div className="prottoyon-section-title"><span>০১</span><div><h2>আবেদনকারীর মৌলিক তথ্য</h2><p>বাংলা ও ইংরেজিতে পরিচিতির তথ্য দিন</p></div></div>
      {renderFields(applicantFields, 'applicant')}
      <div className="certificate-fields certificate-select-row"><label>লিঙ্গ<select className={inputClass} value={form.applicant.gender ?? ''} onChange={(event) => updateGroup('applicant', 'gender', event.target.value)}><option value="">নির্বাচন করুন</option><option>পুরুষ</option><option>মহিলা</option></select></label><label>রক্তের গ্রুপ<select className={inputClass} value={form.applicant.bloodGroup ?? ''} onChange={(event) => updateGroup('applicant', 'bloodGroup', event.target.value)}><option value="">নির্বাচন করুন</option>{bloodGroups.map((group) => <option key={group}>{group}</option>)}</select></label><label>ধর্ম<select className={inputClass} value={form.applicant.religion ?? ''} onChange={(event) => updateGroup('applicant', 'religion', event.target.value)}><option value="">নির্বাচন করুন</option>{religions.map((religion) => <option key={religion}>{religion}</option>)}</select></label><label>ভাষা নির্বাচন<select className={inputClass} value={form.applicant.language ?? 'বাংলা'} onChange={(event) => updateGroup('applicant', 'language', event.target.value)}><option>বাংলা</option><option>English</option></select></label></div>
    </section>
    <section className="prottoyon-section"><div className="prottoyon-section-title"><span>০২</span><div><h2>বর্তমান ও স্থায়ী ঠিকানা</h2><p>একই ঠিকানা হলে একবারই পূরণ করুন</p></div></div><fieldset className="address-type-options"><legend>ঠিকানা নির্বাচন</legend><div>{['জন্মস্থান', 'স্থায়ী ঠিকানা', 'বর্তমান ঠিকানা'].map((type) => <label key={type}><input type="checkbox" checked={addressTypes.includes(type)} onChange={(event) => setAddressTypes((current) => event.target.checked ? [...current, type] : current.filter((item) => item !== type))}/><span>✓</span>{type}</label>)}<label><input type="checkbox" checked={embassyBirth} onChange={(event) => setEmbassyBirth(event.target.checked)}/><span>✓</span>আপনি যদি বাংলাদেশ দূতাবাসে জন্ম নিবন্ধন আবেদন করতে চান, তবে এটি নির্বাচন করুন</label></div></fieldset>{renderAddress('present', 'বর্তমান ঠিকানা')}<label className="same-address-toggle"><input type="checkbox" checked={sameAddress} onChange={(event) => { const checked = event.target.checked; setSameAddress(checked); if (checked) setForm((current) => ({ ...current, permanent: { ...current.present } })) }}/><span>একই ঠিকানা</span></label>{renderAddress('permanent', 'স্থায়ী ঠিকানা')}</section>
    {usesHeirs ? <section className="prottoyon-section"><div className="prottoyon-section-title"><span>০৩</span><div><h2>মূল / মৃত ব্যক্তির বিবরণ</h2><p>উত্তরাধিকার ও ওয়ারিশ যাচাইয়ের জন্য</p></div></div>{renderFields([['নাম (বাংলা)', 'nameBn'], ['নাম (English)', 'nameEn'], ['পিতা / স্বামীর নাম (বাংলা)', 'fatherSpouseBn'], ['পিতা / স্বামীর নাম (English)', 'fatherSpouseEn'], ['মাতার নাম (বাংলা)', 'motherBn'], ['মাতার নাম (English)', 'motherEn']], 'deceased')}<div className="heirs-heading"><div><h3>উত্তরাধিকারীগণের তালিকা</h3><p>প্রতিটি উত্তরাধিকারীর জন্য আলাদা সারি যোগ করুন</p></div><button type="button" className="secondary-button" onClick={() => setForm((current) => ({ ...current, heirs: [...current.heirs, { ...blankHeir }] }))}><Plus size={15}/> নতুন উত্তরাধিকারী যোগ করুন</button></div><div className="heirs-table-wrap"><table className="heirs-table"><thead><tr><th>নাম (বাংলা)</th><th>নাম (English)</th><th>NID নং</th><th>মোবাইল নং</th><th>জন্মতারিখ</th><th>বয়স</th><th>সম্পর্ক</th><th>মন্তব্য</th><th>মুছুন</th></tr></thead><tbody>{form.heirs.map((heir, index) => <tr key={index}><td><input aria-label={`উত্তরাধিকারী ${index + 1} নাম বাংলা`} className={inputClass} value={heir.nameBn} onChange={(event) => updateHeir(index, 'nameBn', event.target.value)}/></td><td><input aria-label={`উত্তরাধিকারী ${index + 1} নাম ইংরেজি`} className={inputClass} value={heir.nameEn} onChange={(event) => updateHeir(index, 'nameEn', event.target.value)}/></td><td><input aria-label={`উত্তরাধিকারী ${index + 1} NID`} className={inputClass} inputMode="numeric" value={heir.nid} onChange={(event) => updateHeir(index, 'nid', event.target.value)}/></td><td><input aria-label={`উত্তরাধিকারী ${index + 1} মোবাইল`} className={inputClass} inputMode="tel" value={heir.mobile} onChange={(event) => updateHeir(index, 'mobile', event.target.value)}/></td><td><input aria-label={`উত্তরাধিকারী ${index + 1} জন্মতারিখ`} className={inputClass} type="date" value={heir.birthDate} onChange={(event) => updateHeir(index, 'birthDate', event.target.value)}/></td><td className="heir-age">{ageFrom(heir.birthDate)}</td><td><select aria-label={`উত্তরাধিকারী ${index + 1} সম্পর্ক`} className={inputClass} value={heir.relationship} onChange={(event) => updateHeir(index, 'relationship', event.target.value)}><option value="">নির্বাচন</option>{relations.map((relation) => <option key={relation}>{relation}</option>)}</select></td><td><input aria-label={`উত্তরাধিকারী ${index + 1} মন্তব্য`} className={inputClass} value={heir.note} onChange={(event) => updateHeir(index, 'note', event.target.value)}/></td><td><button type="button" className="delete-heir" aria-label={`উত্তরাধিকারী ${index + 1} মুছুন`} disabled={form.heirs.length === 1} onClick={() => setForm((current) => ({ ...current, heirs: current.heirs.filter((_, row) => row !== index) }))}><Trash2 size={15}/></button></td></tr>)}</tbody></table></div></section> : <section className="prottoyon-section"><div className="prottoyon-section-title"><span>০৩</span><div><h2>সনদ-ভিত্তিক মূল বিবরণ</h2><p>{service} সনদের জন্য প্রয়োজনীয় অতিরিক্ত তথ্য</p></div></div>{renderFields(fields, 'serviceDetails')}</section>}
    <section className="prottoyon-section"><div className="prottoyon-section-title"><span>{usesHeirs ? '০৪' : '০৪'}</span><div><h2>সংযুক্তি ও প্রমাণপত্র</h2><p>সর্বোচ্চ ৮টি PDF বা ছবি, প্রতিটি সর্বোচ্চ ১০ MB</p></div></div><label className="certificate-upload"><Upload size={19}/><span><b>{uploading ? 'ফাইল আপলোড হচ্ছে…' : 'PDF / ছবি নির্বাচন করুন'}</b><small>PDF, JPG, PNG, WebP · ব্যক্তিগতভাবে সংরক্ষিত</small></span><input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" multiple disabled={uploading || attachments.length >= 8} onChange={uploadFiles}/></label>{attachments.length > 0 && <ul className="attachment-list">{attachments.map((file) => <li key={file.pathname}><div className="attachment-preview">{file.type.startsWith('image/') ? <img src={`/api/prottoyon/file?pathname=${encodeURIComponent(file.pathname)}`} alt={`${file.name} প্রিভিউ`}/> : <FileText size={19}/>}</div><span><b>{file.name}</b><small>{(file.size / 1024).toLocaleString('bn-BD', { maximumFractionDigits: 0 })} KB</small></span>{file.type === 'application/pdf' && <a href={`/api/prottoyon/file?pathname=${encodeURIComponent(file.pathname)}`} target="_blank" rel="noreferrer" aria-label={`${file.name} প্রিভিউ`}><Eye size={16}/></a>}<a href={`/api/prottoyon/file?pathname=${encodeURIComponent(file.pathname)}&download=1`} download aria-label={`${file.name} ডাউনলোড`}><Download size={16}/></a><button type="button" aria-label={`${file.name} সরান`} onClick={() => setAttachments((current) => current.filter((item) => item.pathname !== file.pathname))}><X size={16}/></button></li>)}</ul>}</section>
    <section className="prottoyon-section"><div className="prottoyon-section-title"><span>০৫</span><div><h2>পরিষদ ও প্রিন্ট সেটিংস</h2><p>আবেদন কপি ও নমুনা সনদে প্রদর্শিত হবে</p></div></div><p className="muted-copy">এই টেমপ্লেট সেটিংস বর্তমান আবেদনের জন্য; সরকারি অনুমোদন বা স্থায়ী প্রশাসনিক পরিবর্তন নয়।</p><div className="certificate-fields admin-fields"><label>পরিষদের নাম<input className={inputClass} value={templateCouncil} onChange={(event) => setTemplateCouncil(event.target.value)} maxLength={160}/></label><label>পরিষদের ঠিকানা<input className={inputClass} value={templateAddress} onChange={(event) => setTemplateAddress(event.target.value)} maxLength={240}/></label><label>পরিষদের ইমেইল<input className={inputClass} type="email" value={templateEmail} onChange={(event) => setTemplateEmail(event.target.value)} maxLength={160}/></label><label>ওয়েবসাইট<input className={inputClass} type="url" value={templateWebsite} onChange={(event) => setTemplateWebsite(event.target.value)} maxLength={240}/></label><label>পরিষদের লোগো<input className={inputClass} type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file && (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024)) { notify('PNG, JPG বা WebP লোগো ২ MB-এর মধ্যে দিন'); event.target.value = ''; return } if (logoUrl) URL.revokeObjectURL(logoUrl); setLogoUrl(file ? URL.createObjectURL(file) : '') }}/></label><label className="watermark-option"><input type="checkbox" checked={watermark} onChange={(event) => setWatermark(event.target.checked)}/> নমুনা জলছাপ দেখান</label></div></section>
    {submitted ? <section className="application-result" aria-live="polite"><div className="application-result-icon"><Check size={22}/></div><div className="application-result-copy"><span className="eyebrow">ডেমো আবেদন সংরক্ষিত</span><h2>Application ID: {submitted.applicationId}</h2><p>এটি আপনার অ্যাকাউন্টে সংরক্ষিত আবেদন কপি—সরকারি রসিদ বা অনুমোদন নয়।</p></div><div className="module-actions"><button className="secondary-button" onClick={() => printDocument('application')}><Download size={15}/> আবেদন কপি PDF</button><button className="primary-button" onClick={() => printDocument('certificate')}><Printer size={15}/> নমুনা সনদ PDF</button></div><div className="summary-table-wrap"><table className="application-summary-table"><tbody>{summaryRows().map(([label, value], index) => <tr key={`${label}-${index}`} className={value ? '' : 'summary-group'}><th>{label}</th><td>{value || '—'}</td></tr>)}</tbody></table>{usesHeirs && <><h3>উত্তরাধিকারীগণের তালিকা</h3><div className="heirs-table-wrap"><table className="heirs-table summary-heirs"><thead><tr><th>নাম (বাংলা / English)</th><th>NID / মোবাইল</th><th>জন্মতারিখ / বয়স</th><th>সম্পর্ক</th><th>মন্তব্য</th></tr></thead><tbody>{form.heirs.map((heir, index) => <tr key={index}><td>{heir.nameBn}<br/>{heir.nameEn}</td><td>{heir.nid}<br/>{heir.mobile}</td><td>{heir.birthDate}<br/>{ageFrom(heir.birthDate)}</td><td>{heir.relationship}</td><td>{heir.note}</td></tr>)}</tbody></table></div></>}</div></section> : <div className="certificate-submit-row"><p>তথ্য পর্যালোচনা করে ডেমো আবেদন কপি তৈরি করুন। আবেদন সরকারি কর্তৃপক্ষের কাছে পাঠানো হবে না।</p><button className="primary-button" disabled={busy || uploading} onClick={submit}><Check size={16}/>{busy ? 'সংরক্ষণ হচ্ছে…' : 'আবেদন কপি তৈরি করুন'}</button></div>}
    <style jsx global>{`.address-type-options{margin:0 0 14px;padding:12px 14px;border:1px solid #e0e9e3;border-radius:9px;background:#fbfdfb}.address-type-options legend{padding:0 5px;color:#456253;font-size:11px;font-weight:700}.address-type-options>div{display:flex;flex-wrap:wrap;gap:8px}.address-type-options label{display:flex;align-items:center;gap:6px;padding:7px 10px;border:1px solid #e1e9e4;border-radius:7px;background:white;color:#51685d;font-size:10px;line-height:1.5}.address-type-options input{accent-color:#087a56}.address-type-options label span{color:#087a56;font-weight:700}.address-type-options label:last-child{flex:1 1 100%}.address-cascade-note{display:block;margin-top:8px;color:#7b8a81;font-size:9px;line-height:1.5}@media(max-width:720px){.address-type-options>div{display:grid;grid-template-columns:1fr}}`}</style>
  </section>
}
