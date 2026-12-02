'use client'

import { useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import { Activity, ArrowDownToLine, ArrowLeft, ArrowRight, Bell, Check, ChevronDown, CircleHelp, Clock3, Copy, ExternalLink, Eye, EyeOff, FileText, Globe2, KeyRound, LayoutDashboard, ListTree, LockKeyhole, LogOut, Menu, Pencil, Plus, Search, ShieldCheck, SlidersHorizontal, Trash2, Upload, UserRound, Users, Wrench, X } from 'lucide-react'
import { AccountSettings } from '@/components/account-settings'
import { NavigationManager, ToolsDirectory } from '@/components/navigation-tools'
import { FullApplicationForm } from '@/components/full-application-form'
import { ApplicationTracker } from '@/components/application-tracker'
import { ProttoyonDashboard } from '@/components/prottoyon-dashboard'
import { signOut } from '@/lib/auth-client'
import type { DashboardSettings } from '@/lib/dashboard-settings-types'
import { VoterTools } from '@/components/voter-tools'

type Application = { id: string; portal: string; applicant: string; date: string; status: string; service: string; mobile?: string; birthDate?: string; registrationNo?: string }
const portals = [
  { name: 'BDRIS Portal', domain: 'bdris.gov.bd', sub: 'জন্ম ও মৃত্যু নিবন্ধন', icon: 'ব', tint: 'mint', service: 'নতুন জন্ম নিবন্ধন' },
  { name: 'Everify BDRIS', domain: 'everify.bdris.gov.bd', sub: 'সনদ ও নিবন্ধন যাচাই', icon: '✓', tint: 'blue', service: 'সনদ যাচাই' },
  { name: 'EkappBD', domain: 'ekappbd.com', sub: 'এক ঠিকানায় সরকারি সেবা', icon: 'এ', tint: 'violet', service: 'EkappBD সেবা' },
  { name: 'BDFast Portal', domain: 'bdfast.app', sub: 'দ্রুত নাগরিক সেবা', icon: 'B', tint: 'amber', service: 'BDFast সেবা' },
  { name: 'Easy App Portal', domain: 'easyapp.com.bd', sub: 'সহজ আবেদন ব্যবস্থাপনা', icon: 'E', tint: 'rose', service: 'EasyApp সেবা' },
]
type OfficialPortal = { id: string; name: string; domains: string[]; username: string; password: string; description: string; tone: string }
const initialOfficialPortals: OfficialPortal[] = [
  { id: 'vcmis', name: 'VCMIS Village Courts', domains: ['vcmis-villagecourts.org'], username: 'vcmis-demo-user', password: 'DEMO-ONLY-VCMIS', description: 'গ্রাম আদালত ব্যবস্থাপনা তথ্য সিস্টেম', tone: 'mint' },
  { id: 'npf', name: 'NPF Backoffice', domains: ['idp.portal.gov.bd', 'backoffice.portal.gov.bd'], username: 'npf-demo-id', password: 'DEMO-ONLY-NPF', description: 'জাতীয় পোর্টাল ব্যাকঅফিস', tone: 'blue' },
  { id: 'dwa', name: 'DWA VWB Portal', domains: ['dwavwb.gov.bd/vwb/login'], username: 'dwa-demo-user', password: 'DEMO-ONLY-DWA', description: 'মহিলা বিষয়ক অধিদপ্তর · VWB', tone: 'violet' },
]
const demoVoters = [
  { name: 'ডেমো নাগরিক - ০১', nid: '•••• •••• ১২৩৪', father: 'ডেমো পিতা', mother: 'ডেমো মাতা', address: 'মডেল ওয়ার্ড, ঢাকা', number: 'DEMO-001' },
  { name: 'ডেমো নাগরিক - ০২', nid: '•••• •••• ৫৬৭৮', father: 'নমুনা অভিভাবক', mother: 'নমুনা অভিভাবক', address: 'নমুনা এলাকা, চট্টগ্রাম', number: 'DEMO-002' },
]

export default function DashboardClient({ userId, userName, userEmail, initialSettings }: { userId: string; userName: string; userEmail: string; initialSettings: DashboardSettings }) {
  const [section, setSection] = useState<'services' | 'applications' | 'voters' | 'official' | 'certificates' | 'tools' | 'navigation' | 'account'>('services')
  const [preferences, setPreferences] = useState<DashboardSettings>(initialSettings)
  const [voterTab, setVoterTab] = useState(0)
  const [service, setService] = useState<string | null>(null)
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({ name: '', mobile: '', district: '', address: '', notes: '' })
  const [draftSaved, setDraftSaved] = useState(false)
  const [applications, setApplications] = useState<Application[]>([
    { id: 'NSB-2026-04821', portal: 'BDRIS Portal', applicant: 'ডেমো নাগরিক - ০১', date: '২৮ মে, ২০২৬', status: 'অসম্পূর্ণ', service: 'জন্ম নিবন্ধন', mobile: '01••••••০১২৩', birthDate: '২০২০-০২-১২', registrationNo: 'BRN-DEMO-001' },
    { id: 'NSB-2026-04796', portal: 'BDRIS Portal', applicant: 'ডেমো নাগরিক - ০২', date: '২৪ মে, ২০২৬', status: 'সফল', service: 'জন্ম সংশোধন', mobile: '01••••••০৪৫৬', birthDate: '২০১৮-০৭-০৪', registrationNo: 'BRN-DEMO-002' },
    { id: 'NSB-2026-04732', portal: 'BDRIS Portal', applicant: 'ডেমো নাগরিক - ০৩', date: '১৯ মে, ২০২৬', status: 'ড্রাফট', service: 'মৃত্যু নিবন্ধন', mobile: '01••••••০৭৮৯', birthDate: '১৯৫৫-০৯-১৬', registrationNo: '—' },
  ])
  const [searchText, setSearchText] = useState('')
  const [searched, setSearched] = useState(false)
  const [symbol, setSymbol] = useState('নৌকা')
  const [candidate, setCandidate] = useState('মো: করিম')
  const [uploaded, setUploaded] = useState('')
  const [freeSearch, setFreeSearch] = useState(false)
  const [notice, setNotice] = useState('')
  const [officialPortals, setOfficialPortals] = useState<OfficialPortal[]>(initialOfficialPortals)
  const [visiblePasswords, setVisiblePasswords] = useState<string[]>([])
  const [portalDialog, setPortalDialog] = useState<OfficialPortal | 'new' | null>(null)

  const services = useMemo(() => [
    { name: 'নতুন জন্ম নিবন্ধন', portal: 'BDRIS Portal' }, { name: 'মৃত্যু নিবন্ধন', portal: 'BDRIS Portal' },
    { name: 'তথ্য সংশোধন', portal: 'BDRIS Portal' }, { name: 'সনদ যাচাই', portal: 'Everify BDRIS' },
    { name: 'EkappBD সেবা', portal: 'EkappBD' }, { name: 'BDFast সেবা', portal: 'BDFast Portal' }, { name: 'EasyApp সেবা', portal: 'Easy App Portal' },
  ], [])

  function notify(message: string) { setNotice(message); window.setTimeout(() => setNotice(''), 2800) }
  function updateForm(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }))
    setDraftSaved(true)
  }
  function startService(name: string) { setService(name); setStep(0); setForm({ name: '', mobile: '', district: '', address: '', notes: '' }); setDraftSaved(false) }
  function submitApplication() {
    if (!form.name.trim()) { setStep(0); notify('আবেদনকারীর নাম লিখুন'); return }
    const app: Application = { id: `NSB-2026-${Math.floor(10000 + Math.random() * 89999)}`, portal: services.find((item) => item.name === service)?.portal ?? 'BDRIS Portal', applicant: form.name, date: 'আজ', status: 'সিমুলেটেড জমা', service: service ?? 'নাগরিক সেবা' }
    setApplications((current) => [app, ...current]); setService(null); setSection('applications'); notify('ডেমো আবেদন তৈরি হয়েছে — সরকারি পোর্টালে পাঠানো হয়নি')
  }
  function reSubmit(app: Application) { setApplications((items) => [{ ...app, id: `NSB-2026-${Math.floor(10000 + Math.random() * 89999)}`, date: 'আজ', status: 'সিমুলেটেড পুনরায় জমা' }, ...items]); notify('ডেমো পুনরায় জমা সম্পন্ন') }
  function downloadCopy(app: Application) {
    const text = `Nagorik Seba BD — Demo application copy\nApplication ID: ${app.id}\nApplicant: ${app.applicant}\nService: ${app.service}\nPortal: ${app.portal}\nStatus: ${app.status}\n\nThis is a demonstration only. Not submitted to a government portal.`
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); link.download = `${app.id}-demo.txt`; link.click(); URL.revokeObjectURL(link.href)
  }

  return (
    <div className="app-shell" data-theme={preferences.theme}>
      <aside className="sidebar">
        <a className="brand" href="#home" onClick={(event) => { event.preventDefault(); setSection('services'); setService(null) }}><span className="brand-mark">ন</span><span><strong>Nagorik Seba BD</strong><small>নাগরিক সেবার ডিজিটাল ঠিকানা</small></span></a>
        <div className="side-label">ওয়ার্কস্পেস</div>
        <button className={`nav-link ${section === 'services' ? 'active' : ''}`} onClick={() => { setSection('services'); setService(null) }}><LayoutDashboard size={18}/> অনলাইন সেবা</button>
        <button className={`nav-link ${section === 'applications' ? 'active' : ''}`} onClick={() => { setSection('applications'); setService(null) }}><FileText size={18}/> আমার আবেদনসমূহ <span className="nav-count">{applications.length}</span></button>
        <button className={`nav-link ${section === 'certificates' ? 'active' : ''}`} onClick={() => { setSection('certificates'); setService(null) }}><FileText size={18}/> প্রত্যয়ন সনদ</button>
        <button className={`nav-link ${section === 'voters' ? 'active' : ''}`} onClick={() => { setSection('voters'); setService(null) }}><Users size={18}/> ভোটার তথ্য বিডি <span className="demo-tag">ডেমো</span></button>
        <button className={`nav-link ${section === 'tools' ? 'active' : ''}`} onClick={() => { setSection('tools'); setService(null) }}><Wrench size={18}/> বিডি টুলস</button>
        <button className={`nav-link ${section === 'official' ? 'active' : ''}`} onClick={() => { setSection('official'); setService(null) }}><LockKeyhole size={18}/> অফিসিয়াল লগইন</button>
        <button className={`nav-link ${section === 'navigation' ? 'active' : ''}`} onClick={() => { setSection('navigation'); setService(null) }}><ListTree size={18}/> মেনু ম্যানেজার <span className="demo-tag">ডেমো</span></button>
        <div className="side-label side-label-gap">আপনার অ্যাকাউন্ট</div>
        <button className={`nav-link ${section === 'account' ? 'active' : ''}`} onClick={() => { setSection('account'); setService(null) }}><UserRound size={18}/> আমার প্রোফাইল</button>
        <button className="nav-link" onClick={() => { setSection('account'); setService(null); notify('নোটিফিকেশন ট্যাব থেকে আপডেট দেখুন') }}><Bell size={18}/> নোটিফিকেশন</button>
        <button className="nav-link" onClick={() => { setSection('account'); setService(null); notify('সহায়তা ও সাপোর্ট ট্যাব খুলুন') }}><CircleHelp size={18}/> সহায়তা ও সাপোর্ট</button>
        <div className="sidebar-bottom"><div className="secure-note"><ShieldCheck size={18}/><span><b>ডেমো ও গোপনীয়তা</b><small>এখানে বাস্তব ভোটার ডেটা নেই</small></span></div><div className="profile-mini"><span className="avatar">{userName.trim().charAt(0) || 'ন'}</span><span><b>{userName || 'নাগরিক ব্যবহারকারী'}</b><small>{userEmail}</small></span><button className="signout-button" aria-label="সাইন আউট" title="সাইন আউট" onClick={async () => { Object.keys(window.sessionStorage).filter((key) => key.startsWith(`nagorik-seba-draft-v2-${userId}-`)).forEach((key) => window.sessionStorage.removeItem(key)); await signOut(); window.location.assign('/sign-in') }}><LogOut size={15}/></button></div></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><button className="mobile-menu" aria-label="মেনু" onClick={() => notify('সাইডবারটি বড় পর্দায় দেখুন')}><Menu size={20}/></button><div className="breadcrumbs">ড্যাশবোর্ড <span>/</span> <b>{section === 'services' ? (service ?? 'অনলাইন সেবা') : section === 'applications' ? 'আবেদন তালিকা' : section === 'voters' ? 'ভোটার তথ্য বিডি' : section === 'official' ? 'অফিশিয়াল লগইন ড্যাশবোর্ড' : section === 'certificates' ? 'প্রত্যয়ন সনদ' : section === 'tools' ? 'বিডি টুলস' : section === 'navigation' ? 'মেনু ম্যানেজার' : 'আমার অ্যাকাউন্ট'}</b></div><div className="top-actions"><span className="secure-pill"><span/> নিরাপদ সেশন</span><button className="icon-button" aria-label="সাহায্য" onClick={() => setSection('account')}><CircleHelp size={18}/></button><span className="avatar avatar-small">{userName.trim().charAt(0) || 'ন'}</span></div></header>
        <div className="content">
          {service ? <FullApplicationForm service={service} draftScope={userId} onClose={() => setService(null)}/> : section === 'services' ? <ServicesPage portals={portals} services={services} visibleWidgets={preferences.widgets} applicationCount={applications.length} onStart={startService} onOpenApplications={() => setSection('applications')} onOpenCertificates={() => setSection('certificates')} onOpenVoters={() => setSection('voters')} onOpenOfficial={() => setSection('official')} onOpenSettings={() => setSection('account')}/> : section === 'applications' ? <ApplicationTracker applications={applications} onEdit={(app) => { setForm({ name: app.applicant, mobile: app.mobile ?? '', district: '', address: '', notes: '' }); setService(app.service); setStep(0) }} onDelete={(app) => { setApplications((current) => current.filter((item) => item.id !== app.id)); notify('ডেমো আবেদনটি তালিকা থেকে মুছে ফেলা হয়েছে') }} notify={notify}/> : section === 'voters' ? <VoterTools notify={notify}/> : section === 'official' ? <OfficialDashboard portals={officialPortals} setPortals={setOfficialPortals} dialog={portalDialog} setDialog={setPortalDialog} visiblePasswords={visiblePasswords} setVisiblePasswords={setVisiblePasswords} notify={notify}/> : section === 'certificates' ? <ProttoyonDashboard notify={notify}/> : section === 'tools' ? <ToolsDirectory notify={notify}/> : section === 'navigation' ? <NavigationManager notify={notify}/> : <AccountSettings userName={userName} userEmail={userEmail} settings={preferences} setSettings={setPreferences} notify={notify}/>}
        </div>
      </main>
      {notice && <div className="toast" role="status"><Check size={17}/>{notice}<button onClick={() => setNotice('')} aria-label="বন্ধ করুন"><X size={15}/></button></div>}
    </div>
  )
}

function ServicesPage({ portals, services, visibleWidgets, applicationCount, onStart, onOpenApplications, onOpenCertificates, onOpenVoters, onOpenOfficial, onOpenSettings }: { portals: { name: string; domain: string; sub: string; icon: string; tint: string; service: string }[]; services: { name: string; portal: string }[]; visibleWidgets: string[]; applicationCount: number; onStart: (name: string) => void; onOpenApplications: () => void; onOpenCertificates: () => void; onOpenVoters: () => void; onOpenOfficial: () => void; onOpenSettings: () => void }) {
  return <>
    <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot"/> নাগরিক সেবা কেন্দ্র <span className="demo-tag">ডেমো</span></div><h1>আপনার প্রয়োজনীয় সেবা,<br/><span>এক জায়গাতেই।</span></h1><p>সরকারি সেবার ডেমো ড্যাশবোর্ড—এখান থেকে কোনো বাস্তব আবেদন পাঠানো হয় না।</p></div><div className="welcome-art"><div className="art-circle"><Globe2 size={35}/></div><div className="art-card"><ShieldCheck size={16}/> এক ঠিকানায় সেবা</div></div></div>
    {visibleWidgets.includes('services') && <><div className="section-heading"><div><h2>সেবা পোর্টাল</h2><p>সরকারি ও নাগরিক সেবা প্ল্যাটফর্ম বেছে নিন</p></div><button className="text-button" onClick={onOpenApplications}>আবেদন তালিকা <ArrowRight size={15}/></button></div><div className="portal-grid">{portals.map((portal) => <article className="portal-card portal-card-clickable" key={portal.name} role="button" tabIndex={0} onClick={() => onStart(portal.service)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onStart(portal.service) } }}><div className={`portal-icon ${portal.tint}`}>{portal.icon}</div><span className="external-mark"><Globe2 size={14}/></span><h3>{portal.name}</h3><div className="portal-domain">{portal.domain}</div><p>{portal.sub}</p><span className="portal-action">ফরম খুলুন <ArrowRight size={15}/></span></article>)}</div><div className="section-heading service-heading"><div><h2>জনপ্রিয় সেবা</h2><p>ডেমো আবেদন ফরম খুলুন</p></div><span className="count-label">{services.length}টি সেবা</span></div><div className="service-grid">{services.map((item, index) => <button className="service-tile" key={item.name} onClick={() => onStart(item.name)}><span className={`service-index index-${index % 4}`}>{['জ','ম','স','য','ন','অ'][index]}</span><span className="tile-copy"><b>{item.name}</b><small>{item.portal}</small></span><ArrowRight size={16}/></button>)}</div></>}
    <div className="dashboard-widgets">{visibleWidgets.includes('applications') && <button className="dashboard-widget" onClick={onOpenApplications}><FileText size={19}/><span><b>আবেদন তালিকা</b><small>জন্ম ও মৃত্যু নিবন্ধন · ডেমো রেকর্ড: {applicationCount.toLocaleString('bn-BD')}টি</small></span><ArrowRight size={15}/></button>}{visibleWidgets.includes('certificates') && <button className="dashboard-widget" onClick={onOpenCertificates}><ShieldCheck size={19}/><span><b>প্রত্যয়ন সনদ</b><small>৪৫+ ডেমো সনদ ফরম</small></span><ArrowRight size={15}/></button>}{visibleWidgets.includes('voters') && <button className="dashboard-widget" onClick={onOpenVoters}><Users size={19}/><span><b>ভোটার ডেমো</b><small>কাল্পনিক রেকর্ড ও টুলস</small></span><ArrowRight size={15}/></button>}{visibleWidgets.includes('official') && <button className="dashboard-widget" onClick={onOpenOfficial}><LockKeyhole size={19}/><span><b>অফিশিয়াল পোর্টাল</b><small>নিরাপদে নিজে লগইন করুন</small></span><ArrowRight size={15}/></button>}</div>
    {visibleWidgets.includes('notifications') && <div className="info-banner"><div className="info-symbol"><ShieldCheck size={20}/></div><div><b>সেবা ব্যবহারের নোটিশ</b><p>এটি একটি ডেমো। কোনো আবেদন সরকারি দপ্তরে জমা হয় না; বাস্তব তথ্য বা পাসওয়ার্ড ব্যবহার করবেন না।</p></div><ArrowRight size={18}/></div>}
    {visibleWidgets.length === 0 && <div className="module-empty"><b>সব উইজেট লুকানো</b><span>ড্যাশবোর্ড সেটিংস থেকে অন্তত একটি উইজেট চালু করুন।</span><button className="text-button" onClick={onOpenSettings}>সেটিংস খুলুন</button></div>}
  </>
}

function LegacyServiceForm({ service, step, setStep, form, updateForm, saved, onClose, onSubmit }: { service: string; step: number; setStep: (value: number) => void; form: { name: string; mobile: string; district: string; address: string; notes: string }; updateForm: (key: keyof typeof form, value: string) => void; saved: boolean; onClose: () => void; onSubmit: () => void }) {
  const steps = ['আবেদনকারীর তথ্য', 'ঠিকানা ও সেবা', 'যাচাই ও জমা']
  return <div className="form-page"><button className="back-link" onClick={onClose}><ArrowLeft size={16}/> সেবায় ফিরে যান</button><div className="form-title-row"><div><div className="eyebrow">অনলাইন সেবা <span>/</span> নতুন আবেদন</div><h1>{service}</h1><p>নিচের ধাপগুলো সম্পন্ন করে আবেদন তৈরি করুন।</p></div><span className={`draft-indicator ${saved ? 'saved' : ''}`}><span/>{saved ? 'এই সেশনে ড্রাফট আপডেট' : 'ড্রাফট প্রস্তুত'}</span></div><div className="stepper">{steps.map((label, index) => <div className={`step-item ${step === index ? 'current' : ''} ${step > index ? 'done' : ''}`} key={label}><span>{step > index ? <Check size={14}/> : `0${index + 1}`}</span><b>{label}</b>{index < 2 && <i/>}</div>)}</div><div className="form-card"><div className="form-card-head"><div><span className="form-kicker">ধাপ {step + 1} / ৩</span><h2>{steps[step]}</h2><p>{step === 0 ? 'আবেদনকারীর পরিচিতির তথ্য দিন' : step === 1 ? 'যোগাযোগ ও সেবার বিবরণ পূরণ করুন' : 'তথ্যগুলো যাচাই করে ডেমো আবেদন জমা দিন'}</p></div><FileText size={22}/></div>{step === 0 ? <div className="form-fields"><label>আবেদনকারীর পূর্ণ নাম <em>*</em><input value={form.name} onChange={(e) => updateForm('name', e.target.value)} placeholder="বাংলায় পূর্ণ নাম লিখুন"/></label><label>মোবাইল নম্বর<input value={form.mobile} onChange={(e) => updateForm('mobile', e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel"/></label></div> : step === 1 ? <div className="form-fields"><label>জেলা<select value={form.district} onChange={(e) => updateForm('district', e.target.value)}><option value="">জেলা নির্বাচন করুন</option>{['ঢাকা','চট্টগ্রাম','রাজশাহী','খুলনা','সিলেট','বরিশাল','রংপুর','ময়মনসিংহ'].map((item) => <option key={item}>{item}</option>)}</select></label><label>বর্তমান ঠিকানা<input value={form.address} onChange={(e) => updateForm('address', e.target.value)} placeholder="গ্রাম/মহল্লা, উপজেলা"/></label><label className="full-field">অতিরিক্ত তথ্য<textarea value={form.notes} onChange={(e) => updateForm('notes', e.target.value)} placeholder="প্রয়োজনীয় তথ্য লিখুন" rows={3}/></label></div> : <div className="review-box"><div><span>সেবার নাম</span><b>{service}</b></div><div><span>আবেদনকারীর নাম</span><b>{form.name || '—'}</b></div><div><span>মোবাইল</span><b>{form.mobile || '—'}</b></div><div><span>ঠিকানা</span><b>{[form.district, form.address].filter(Boolean).join(', ') || '—'}</b></div><p className="demo-callout"><ShieldCheck size={16}/> এটি একটি ডেমো আবেদন; কোনো সরকারি পোর্টালে তথ্য পাঠানো হবে না।</p></div>}<div className="form-footer"><span><ShieldCheck size={15}/> আপনার তথ্য সুরক্ষিত রাখুন</span><div>{step > 0 && <button className="secondary-button" onClick={() => setStep(step - 1)}>পেছনে</button>}{step < 2 ? <button className="primary-button" onClick={() => setStep(step + 1)}>পরবর্তী ধাপ <ArrowRight size={16}/></button> : <button className="primary-button" onClick={onSubmit}>সাবমিট করুন <ArrowRight size={16}/></button>}</div></div></div><p className="form-footnote"><Clock3 size={14}/> এই সেশনে ফর্মের খসড়া স্বয়ংক্রিয়ভাবে রাখা হচ্ছে। পেজ বন্ধ করলে মুছে যাবে।</p></div>
}

function ApplicationsPage({ applications, onDownload, onEdit, onResubmit }: { applications: Application[]; onDownload: (app: Application) => void; onEdit: (app: Application) => void; onResubmit: (app: Application) => void }) {
  return <><div className="page-intro"><div className="eyebrow">আপনার ওয়ার্কস্পেস <span className="demo-tag">ডেমো ডেটা</span></div><h1>আবেদন তালিকা</h1><p>নমুনা আবেদন ও এই সেশনে তৈরি ডেমো রেকর্ড দেখুন; কোনো আবেদন সরকারি পোর্টালে জমা হয়নি।</p></div><div className="stats-strip"><div><span className="stat-icon green"><FileText size={18}/></span><span><small>সর্বমোট আবেদন</small><b>{applications.length.toLocaleString('bn-BD')}</b></span></div><div><span className="stat-icon amber-bg"><Clock3 size={18}/></span><span><small>প্রক্রিয়াধীন</small><b>{applications.filter((a) => a.status.includes('প্রক্রিয়াধীন')).length.toLocaleString('bn-BD')}</b></span></div><div><span className="stat-icon blue-bg"><Check size={18}/></span><span><small>সম্পন্ন / জমাকৃত</small><b>{applications.filter((a) => a.status.includes('সফল')).length.toLocaleString('bn-BD')}</b></span></div></div><div className="table-card"><div className="table-heading"><div><h2>সকল আবেদন</h2><p>সাম্প্রতিক আবেদনসমূহ</p></div><span className="count-label">{applications.length}টি রেকর্ড</span></div><div className="table-scroll"><table><thead><tr><th>আবেদন আইডি</th><th>পোর্টাল / সেবা</th><th>আবেদনকারী</th><th>তারিখ</th><th>অবস্থা</th><th>অ্যাকশন</th></tr></thead><tbody>{applications.map((app) => <tr key={app.id}><td><b className="app-id">{app.id}</b></td><td><b>{app.portal}</b><small className="cell-sub">{app.service}</small></td><td>{app.applicant}</td><td>{app.date}</td><td><span className={`status ${app.status.includes('সফল') ? 'status-done' : app.status.includes('খসড়া') ? 'status-draft' : 'status-pending'}`}><i/>{app.status}</span></td><td><div className="row-actions"><button title="আবেদন কপি ডাউনলোড" aria-label="আবেদন কপি ডাউনলোড" onClick={() => onDownload(app)}><ArrowDownToLine size={16}/></button><button title="এডিট আবেদন" aria-label="এডিট আবেদন" onClick={() => onEdit(app)}><SlidersHorizontal size={15}/></button><button title="রি-সাবমিট" aria-label="রি-সাবমিট" onClick={() => onResubmit(app)}><ArrowRight size={16}/></button></div></td></tr>)}</tbody></table></div>{applications.length === 0 && <div className="empty-state">এখনও কোনো আবেদন নেই। অনলাইন সেবা থেকে আবেদন শুরু করুন।</div>}<div className="table-note"><ShieldCheck size={15}/> ডেমো তালিকার কোনো আবেদন বাস্তব সরকারি পোর্টালে পাঠানো হয়নি।</div></div></>
}

function OfficialDashboard({ portals, setPortals, dialog, setDialog, visiblePasswords, setVisiblePasswords, notify }: { portals: OfficialPortal[]; setPortals: Dispatch<SetStateAction<OfficialPortal[]>>; dialog: OfficialPortal | 'new' | null; setDialog: (value: OfficialPortal | 'new' | null) => void; visiblePasswords: string[]; setVisiblePasswords: (ids: string[]) => void; notify: (message: string) => void }) {
  async function copyValue(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value)
      notify(`${label} কপি হয়েছে`)
    } catch {
      notify('ক্লিপবোর্ডে কপি করা যায়নি')
    }
  }

  function savePortal(portal: OfficialPortal) {
    setPortals((current) => portal.id && current.some((item) => item.id === portal.id)
      ? current.map((item) => item.id === portal.id ? portal : item)
      : [...current, { ...portal, id: `custom-${Date.now()}` }])
    setDialog(null)
    notify('পোর্টাল কার্ডটি এই সেশনে সংরক্ষিত হয়েছে')
  }

  function removePortal(portal: OfficialPortal) {
    if (!window.confirm(`“${portal.name}” কার্ডটি মুছবেন?`)) return
    setPortals(portals.filter((item) => item.id !== portal.id))
    notify('পোর্টাল কার্ড মুছে ফেলা হয়েছে')
  }

  function launchPortal(portal: OfficialPortal) {
    const url = `https://${portal.domains[0]}`
    window.open(url, '_blank', 'noopener,noreferrer')
    notify('অফিশিয়াল সাইট খুলেছে। নিরাপত্তার জন্য লগইন নিজে সম্পন্ন করুন; অটো-ফিল বন্ধ।')
  }

  return <>
    <div className="official-intro">
      <div>
        <div className="eyebrow"><span className="live-dot"/> অ্যাকাউন্ট শর্টকাট</div>
        <h1>অফিশিয়াল লগইন ড্যাশবোর্ড</h1>
        <p>প্রয়োজনীয় সরকারি পোর্টালগুলো এক জায়গা থেকে খুলুন।</p>
      </div>
      <button className="primary-button" onClick={() => setDialog('new')}><Plus size={16}/> নতুন পোর্টাল যুক্ত করুন</button>
    </div>
    <div className="credential-safety"><LockKeyhole size={18}/><div><b>নিরাপদ ডেমো ভিউ</b><p>কার্ডে কেবল নমুনা অ্যাকাউন্ট দেখানো হয়েছে। এই ডেমো বাস্তব পাসওয়ার্ড সংরক্ষণ বা সরকারি সাইটে অটো-ফিল করে না। অফিসিয়াল সাইটে নিজে যাচাই করে লগইন করুন।</p></div></div>
    <div className="official-grid">{portals.map((portal) => {
      const showPassword = visiblePasswords.includes(portal.id)
      return <article className="official-card" key={portal.id}>
        <div className="official-card-head"><span className={`official-icon ${portal.tone}`}><KeyRound size={20}/></span><div className="official-card-title"><h2>{portal.name}</h2><p>{portal.description}</p></div><div className="portal-manage"><button aria-label={`${portal.name} সম্পাদনা`} title="সম্পাদনা" onClick={() => setDialog(portal)}><Pencil size={15}/></button><button aria-label={`${portal.name} মুছুন`} title="মুছুন" onClick={() => removePortal(portal)}><Trash2 size={15}/></button></div></div>
        <div className="official-domains">{portal.domains.map((domain) => <a key={domain} href={`https://${domain}`} target="_blank" rel="noreferrer"><Globe2 size={13}/>{domain}<ExternalLink size={12}/></a>)}</div>
        <div className="credential-field"><label>Username / User ID</label><div><span>{portal.username}</span><button title="User ID কপি" aria-label="User ID কপি" onClick={() => copyValue(portal.username, 'User ID')}><Copy size={14}/></button></div></div>
        <div className="credential-field"><label>পাসওয়ার্ড <span>ডেমো</span></label><div><span className="credential-secret">{showPassword ? portal.password : '••••••••••••'}</span><button title={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'} aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'} onClick={() => setVisiblePasswords(showPassword ? visiblePasswords.filter((id) => id !== portal.id) : [...visiblePasswords, portal.id])}>{showPassword ? <EyeOff size={14}/> : <Eye size={14}/>}</button><button title="ডেমো পাসওয়ার্ড কপি" aria-label="ডেমো পাসওয়ার্ড কপি" onClick={() => copyValue(portal.password, 'ডেমো পাসওয়ার্ড')}><Copy size={14}/></button></div></div>
        <button className="portal-login-button" onClick={() => launchPortal(portal)}><ExternalLink size={15}/> পোর্টাল খুলুন <span>লগইন নিজে করুন</span></button>
      </article>
    })}</div>
    <div className="official-footnote"><ShieldCheck size={15}/> বাস্তব ব্যবহারকারীর নাম বা পাসওয়ার্ড এই ডেমোতে লিখবেন না। সংযোগ/অটো-ফিল কোনো সরকারি পোর্টালে সক্রিয় নয়।</div>
    {dialog && <PortalEditor key={dialog === 'new' ? 'new' : dialog.id} portal={dialog === 'new' ? null : dialog} onSave={savePortal} onClose={() => setDialog(null)}/>}
  </>
}

function normalizePortalDomain(value: string) {
  const normalized = value.trim().replace(/^https?:\/\//i, '')
  return /^[a-z0-9.-]+(?:\/[a-z0-9._~-]*)*$/i.test(normalized) ? normalized : ''
}

function PortalEditor({ portal, onSave, onClose }: { portal: OfficialPortal | null; onSave: (portal: OfficialPortal) => void; onClose: () => void }) {
  const [name, setName] = useState(portal?.name ?? '')
  const [domain, setDomain] = useState(portal?.domains[0] ?? '')
  const [username, setUsername] = useState(portal?.username ?? '')
  const [password, setPassword] = useState(portal?.password ?? '')
  const [description, setDescription] = useState(portal?.description ?? '')
  return <div className="portal-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="portal-modal" role="dialog" aria-modal="true" aria-labelledby="portal-modal-title"><div className="portal-modal-head"><div><div className="eyebrow">পোর্টাল সেটআপ</div><h2 id="portal-modal-title">{portal ? 'পোর্টাল সম্পাদনা' : 'নতুন পোর্টাল যুক্ত করুন'}</h2></div><button className="modal-close" onClick={onClose} aria-label="বন্ধ করুন"><X size={18}/></button></div><div className="portal-form-grid"><label>পোর্টালের নাম<input value={name} onChange={(event) => setName(event.target.value)} placeholder="যেমন: অফিস পোর্টাল"/></label><label>ওয়েবসাইট / ডোমেইন<input value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="portal.gov.bd"/></label><label>Username / User ID<input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="ডেমো আইডি" autoComplete="off"/></label><label>পাসওয়ার্ড (ডেমো)<input value={password} onChange={(event) => setPassword(event.target.value)} placeholder="কোনো বাস্তব পাসওয়ার্ড নয়" autoComplete="new-password"/></label><label className="modal-full-field">বিবরণ<input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="এই পোর্টালটি কী কাজে লাগে"/></label></div><p className="modal-safety"><LockKeyhole size={14}/> তথ্য শুধু বর্তমান ব্রাউজার সেশনে থাকবে; বাস্তব credentials দেবেন না।</p><div className="portal-modal-actions"><button className="secondary-button" onClick={onClose}>বাতিল</button><button className="primary-button" disabled={!name.trim() || !normalizePortalDomain(domain)} onClick={() => onSave({ id: portal?.id ?? '', name: name.trim(), domains: [normalizePortalDomain(domain)], username: username.trim() || 'ডেমো আইডি', password: password || 'DEMO-ONLY', description: description.trim() || 'কাস্টম পোর্টাল', tone: portal?.tone ?? 'mint' })}><Check size={15}/> সংরক্ষণ</button></div></section></div>
}

function LegacyVotersPage({ tab, setTab, searchText, setSearchText, searched, setSearched, symbol, setSymbol, candidate, setCandidate, uploaded, setUploaded, freeSearch, setFreeSearch, notify }: { tab: number; setTab: (index: number) => void; searchText: string; setSearchText: (value: string) => void; searched: boolean; setSearched: (value: boolean) => void; symbol: string; setSymbol: (value: string) => void; candidate: string; setCandidate: (value: string) => void; uploaded: string; setUploaded: (value: string) => void; freeSearch: boolean; setFreeSearch: (value: boolean) => void; notify: (message: string) => void }) {
  const tabs = ['অনুসন্ধান ফিল্টার','ভোটার স্লিপ জেনারেটর','ডেটাবেজ সেন্টার','পরিসংখ্যান ও আসন']
  const symbols = ['নৌকা','ধানের শীষ','লাঙ্গল','হাতপাখা','দাঁড়িপাল্লা','আপেল','ফুটবল','প্রতীক ছাড়া']
  const icons: Record<string,string> = { নৌকা:'⛵', 'ধানের শীষ':'🌾', লাঙ্গল:'⚒', হাতপাখা:'☂', দাঁড়িপাল্লা:'⚖', আপেল:'🍎', ফুটবল:'⚽', 'প্রতীক ছাড়া':'—' }
  const uploadFile = (file?: File) => { if (!file) return; setUploaded(file.name); notify('ফাইলটি শুধু ডেমো তালিকায় দেখানো হয়েছে; কোনো OCR বা ডেটা নিষ্কাশন হয়নি') }
  return <><div className="page-intro"><div className="eyebrow">নাগরিক তথ্য সরঞ্জাম <span className="demo-tag">ডেমো মোড</span></div><h1>ভোটার তথ্য বিডি</h1><p>নমুনা ইন্টারফেস—কোনো বাস্তব ভোটার ডেটাবেজ বা সরকারি ভোটার তথ্যের সাথে সংযুক্ত নয়।</p></div><div className="voter-warning"><ShieldCheck size={17}/><span><b>গোপনীয়তা সুরক্ষা:</b> এখানে কেবল কাল্পনিক ডেমো তথ্য দেখানো হয়। বাস্তব NID/ভোটার তালিকা অনুসন্ধান, আপলোড বা রাজনৈতিক লক্ষ্য নির্ধারণ সমর্থিত নয়।</span></div><div className="tabs" role="tablist">{tabs.map((label,index)=><button role="tab" aria-selected={tab===index} className={tab===index?'selected':''} onClick={()=>setTab(index)} key={label}>{label}</button>)}</div>
    {tab===0 && <div className="voter-panel"><div className="panel-title-row"><div><h2>নমুনা ভোটার অনুসন্ধান</h2><p>শুধুমাত্র কাল্পনিক ডেমো রেকর্ডে অনুসন্ধান করুন</p></div><label className="switch-label">উন্মুক্ত ডেমো সার্চ <button className={`toggle ${freeSearch?'on':''}`} aria-label="ডেমো সার্চ চালু বন্ধ" aria-pressed={freeSearch} onClick={()=>setFreeSearch(!freeSearch)}><i/></button></label></div><div className="filter-grid"><label>ধাপ ১: বিভাগ<select><option>বিভাগ নির্বাচন</option><option>ঢাকা</option><option>চট্টগ্রাম</option><option>রাজশাহী</option></select></label><label>ধাপ ২: জেলা<select><option>জেলা নির্বাচন</option><option>ঢাকা</option><option>চট্টগ্রাম</option></select></label><label>ধাপ ৩: থানা/উপজেলা<select><option>থানা/উপজেলা</option><option>মডেল উপজেলা (ডেমো)</option></select></label><label>ইউনিয়ন<select><option>সকল ইউনিয়ন</option><option>ডেমো ইউনিয়ন</option></select></label><label>নাম / NID / ভোটার নং<input value={searchText} onChange={(e)=>setSearchText(e.target.value)} placeholder="নমুনা নাম বা DEMO-001"/></label><label>পিতার নাম<input placeholder="পিতার নাম (ঐচ্ছিক)"/></label><label>মাতার নাম<input placeholder="মাতার নাম (ঐচ্ছিক)"/></label><label>ঠিকানা<input placeholder="ঠিকানার অংশ"/></label></div><div className="filter-actions"><button className="secondary-button" onClick={()=>{setSearchText('');setSearched(false)}}>রিসেট</button><button className="primary-button" onClick={()=>setSearched(true)}><Search size={16}/> অনুসন্ধান করুন</button></div>{searched && <div className="demo-results"><div className="results-label">ডেমো ফলাফল <span>ব্যক্তিগত বাস্তব তথ্য নয়</span></div>{demoVoters.filter((item)=>!searchText || `${item.name} ${item.nid} ${item.number}`.toLowerCase().includes(searchText.toLowerCase()) || searchText.includes('ডেমো')).map((item)=><div className="voter-result" key={item.number}><div className="result-avatar"><UserRound size={18}/></div><div><b>{item.name}</b><small>{item.number} · {item.address}</small></div><button className="mini-button" onClick={()=>{setTab(1);setCandidate(item.name);notify('কাল্পনিক ডেমো রেকর্ড নির্বাচিত')}}>স্লিপ তৈরি করুন <ArrowRight size={14}/></button></div>)}{demoVoters.filter((item)=>!searchText || `${item.name} ${item.nid} ${item.number}`.toLowerCase().includes(searchText.toLowerCase()) || searchText.includes('ডেমো')).length===0&&<p className="no-results">কোনো ডেমো রেকর্ড মেলেনি। DEMO-001 লিখে চেষ্টা করুন।</p>}</div>}</div>}
    {tab===1 && <div className="slip-layout"><div className="voter-panel slip-controls"><div className="panel-title-row"><div><h2>স্লিপ সাজান</h2><p>শুধু নমুনা ডিজাইন, সরকারি নথি নয়</p></div></div><label>ডেমো নাগরিকের নাম<input value={candidate} onChange={(e)=>setCandidate(e.target.value)} placeholder="কাল্পনিক নাম"/></label><label>স্লোগান<input defaultValue="ভোট দিন — আপনার মতামত জানান"/></label><label>ভোটকেন্দ্রের নাম<input defaultValue="মডেল ভোটকেন্দ্র (ডেমো)"/></label><div className="symbol-title">নির্বাচনী প্রতীক <small>ডেমো গ্রাফিক</small></div><div className="symbol-grid">{symbols.map((item)=><button className={symbol===item?'chosen':''} key={item} onClick={()=>setSymbol(item)}><span>{icons[item]}</span><small>{item}</small></button>)}</div><button className="upload-symbol" onClick={()=>notify('কাস্টম প্রতীক আপলোড ডেমোতে নিষ্ক্রিয়')}><Upload size={16}/> কাস্টম প্রতীক আপলোড</button><div className="export-actions"><button onClick={()=>notify('ডেমো স্লিপ প্রস্তুত — ডাউনলোড ফিচার শীঘ্রই আসছে')}><ArrowDownToLine size={15}/> PNG ডাউনলোড</button><button onClick={()=>notify('ডেমো স্লিপের শেয়ার লিংক তৈরি করা যায়নি')}><ArrowRight size={15}/> শেয়ার</button><button onClick={()=>window.print()}><FileText size={15}/> প্রিন্ট</button></div></div><div className="slip-preview-wrap"><div className="preview-heading"><span>লাইভ প্রিভিউ</span><span>প্রিভিউ · ডেমো</span></div><div className="slip-card"><div className="slip-top"><span className="slip-seal">ন</span><span><b>ভোটার স্লিপ</b><small>NAGORIK SEBA BD · DEMO</small></span></div><div className="slip-rule"/><div className="slip-label">নমুনা নাগরিক</div><div className="slip-name">{candidate||'কাল্পনিক নাম'}</div><div className="slip-voter-id">পরিচিতি: DEMO-001 · বাস্তব আইডি নয়</div><div className="slip-symbol">{icons[symbol]}</div><div className="slip-symbol-name">{symbol}</div><div className="slip-slogan">ভোট দিন — আপনার মতামত জানান</div><div className="slip-location"><small>নমুনা ভোটকেন্দ্র</small><b>মডেল ভোটকেন্দ্র (ডেমো)</b></div><div className="slip-watermark">ডেমো · সরকারি নথি নয়</div></div><p className="preview-caption">এই স্লিপটি শুধুমাত্র নকশা প্রদর্শনের জন্য।</p></div></div>}
    {tab===2 && <div className="voter-panel"><div className="panel-title-row"><div><h2>ডেটাবেজ সেন্টার ও PDF OCR Parser</h2><p>ফাইল প্রসেসিং বন্ধ—শুধু UI নমুনা</p></div><span className="demo-tag">নিষ্ক্রিয় ডেমো</span></div><div className="ocr-toggle-row"><div><b>ANSI বাংলা PDF OCR রূপান্তর</b><small>নমুনা মোডে OCR / ব্যক্তিগত ডেটা নিষ্কাশন চালু নয়</small></div><button className="toggle" aria-label="OCR নিষ্ক্রিয়" disabled><i/></button></div><label className="upload-zone" onDragOver={(e)=>e.preventDefault()} onDrop={(e)=>{e.preventDefault();uploadFile(e.dataTransfer.files[0])}}><input type="file" accept=".pdf,.zip,.json,.db,.xlsx,.docx" onChange={(e)=>uploadFile(e.target.files?.[0])}/><span className="upload-round"><Upload size={20}/></span><b>ফাইল এখানে টেনে আনুন অথবা ব্রাউজ করুন</b><small>PDF, ZIP, JSON, DB, XLSX, DOCX · কোনো ফাইল সার্ভারে পাঠানো হবে না</small>{uploaded&&<span className="uploaded-file"><FileText size={15}/>{uploaded}</span>}</label><div className="pdf-search-row"><label>ডেমো PDF স্মার্ট সার্চ<input placeholder="নাম / পিতার নাম / মাতার নাম" disabled/></label><button className="secondary-button" disabled><Search size={15}/> ডেমোতে বন্ধ</button></div><div className="pdf-empty"><FileText size={25}/><b>PDF প্রিভিউ উপলব্ধ নয়</b><span>বাস্তব ভোটার তালিকা থেকে তথ্য পড়া বা হাইলাইট করা এখানে সমর্থিত নয়।</span></div></div>}
    {tab===3 && <div className="voter-panel"><div className="panel-title-row"><div><h2>ভোটার পরিসংখ্যান ও আসন ব্যবস্থাপনা</h2><p>শুধু উদাহরণভিত্তিক aggregate data</p></div><span className="demo-tag">নমুনা ডেটা</span></div><div className="chart-grid"><div className="chart-card"><b>নমুনা ভোটার অনুপাত</b><small>কাল্পনিক পরিসংখ্যান</small><div className="donut-chart"><div><b>১০০%</b><small>ডেমো</small></div></div><div className="legend"><span><i className="male-dot"/> পুরুষ <b>৫২%</b></span><span><i className="female-dot"/> নারী <b>৪৮%</b></span></div></div><div className="chart-card"><b>ইউনিয়নভিত্তিক নমুনা সংখ্যা</b><small>কাল্পনিক aggregate data</small><div className="bar-chart">{[['মডেল ইউনিয়ন',78],['নমুনা ইউনিয়ন ২',59],['নমুনা ইউনিয়ন ৩',42],['নমুনা ইউনিয়ন ৪',66]].map(([name,value])=><div className="bar-row" key={name}><span>{name}</span><i><b style={{width:`${value}%`}}/></i><small>{value}</small></div>)}</div></div></div><div className="seat-table"><h3>নমুনা ভোটকেন্দ্র ব্যবস্থাপনা</h3><div><b>কেন্দ্রের নাম</b><b>ওয়ার্ড</b><b>আসন ধারণক্ষমতা</b><b>অবস্থা</b></div>{[['মডেল কেন্দ্র (ডেমো)','০১','১,২০০','সক্রিয়'],['নমুনা কেন্দ্র ২','০২','৯৫০','সক্রিয়'],['নমুনা কেন্দ্র ৩','০৩','৮০০','পর্যালোচনা']].map(row=><div key={row[0]}><span>{row[0]}</span><span>{row[1]}</span><span>{row[2]}</span><span className="seat-status">{row[3]}</span></div>)}</div></div>}
    <div className="voter-footer-note"><ShieldCheck size={15}/> ডেমো তথ্য কাল্পনিক; আসল ভোটার তথ্য নয়।</div>
  </>
}
