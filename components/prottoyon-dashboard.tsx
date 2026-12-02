'use client'

import { useMemo, useState } from 'react'
import { Award, FileText, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { ProttoyonApplicationForm } from '@/components/prottoyon-application-form'
import { CouncilApplicationDashboard } from '@/components/council-application-dashboard'

const certificateNames = [
  'হোল্ডিং ট্যাক্স সনদ', 'পারিবারিক সনদ', 'ওয়ারিশ সনদ', 'উত্তরাধিকার সনদ', 'ক্ষমতা অর্পণ প্রত্যয়ন', 'নতুন বিদ্যুৎ সংযোগের প্রত্যয়ন', 'মৃত্যু প্রত্যয়ন', 'রোহিঙ্গা নয় প্রত্যয়ন', 'ভোটার তথ্য যাচাই-বাছাই প্রত্যয়ন', 'বেকারত্ব সনদ', 'জাতীয়তা সনদ', 'নাগরিকত্ব সনদ', 'পুনঃবিবাহ সনদ', 'ভূমিহীন সনদ', 'নতুন ভোটার প্রত্যয়ন', 'বিধবা প্রত্যয়ন', 'পেশাগত সনদ', 'সম্প্রদায় সনদ', 'অভিভাবক সম্মতি সনদ', 'মুক্তিযোদ্ধা প্রত্যয়ন', 'কৃষি প্রত্যয়ন', 'অবিবাহিত সনদ', 'বার্ষিক আয়ের সনদ', 'এতিম সনদ', 'বিবাহিত প্রত্যয়ন', 'বিবাহ প্রত্যয়ন', 'যৌতুকবিহীন বিবাহ প্রত্যয়ন', 'পাসপোর্ট প্রদানের প্রত্যয়ন', 'জীবিত ব্যক্তির প্রত্যয়ন', 'মাসিক আয়ের সনদ', 'আর্থিক স্বচ্ছলতার সনদ', 'অবিবাহিত অবস্থায় মৃত্যু সনদ', 'আর্থিক অস্বচ্ছলতার সনদ', 'জাতীয় পরিচয় তথ্য সংশোধন প্রত্যয়ন', 'জাতীয় পরিচয়পত্র তথ্য সংশোধন', 'নিঃসন্তান প্রত্যয়ন', 'চারিত্রিক সনদ', 'অনাপত্তি সনদ', 'ভোটার এলাকা স্থানান্তর প্রত্যয়ন', 'প্রতিবন্ধী সনদ', 'একই ব্যক্তির প্রত্যয়ন', 'উপজাতি সনদ', 'প্রিমিসেস লাইসেন্স', 'ট্রেড লাইসেন্স', 'ভোটার তালিকা বাদ পড়ায় অন্তর্ভুক্তির প্রত্যয়ন', 'পুনঃবিবাহ না হওয়ার প্রত্যয়ন', 'স্থায়ী বাসিন্দা সনদ', 'যানবাহন লাইসেন্স', 'বিবিধ সনদ',
]

export function ProttoyonDashboard({ notify }: { notify: (message: string) => void }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('')
  const [showAdmin, setShowAdmin] = useState(false)
  const [customService, setCustomService] = useState('')
  const [logoData, setLogoData] = useState('')
  const [customServices, setCustomServices] = useState<string[]>([])
  const [council, setCouncil] = useState('মডেল ইউনিয়ন পরিষদ')
  const [address, setAddress] = useState('উপজেলা: মডেল · জেলা: ঢাকা')
  const [email, setEmail] = useState('info@model-union.example')
  const [website, setWebsite] = useState('www.model-union.example')
  const [logoName, setLogoName] = useState('')
  const allCertificates = useMemo(() => [...certificateNames, ...customServices], [customServices])
  const visibleCertificates = allCertificates.filter((name) => name.toLocaleLowerCase('bn').includes(query.trim().toLocaleLowerCase('bn')))

  function addService() {
    const value = customService.trim()
    if (!value) return
    setCustomServices((current) => current.includes(value) ? current : [...current, value])
    setCustomService('')
    notify('সেবা তালিকায় যোগ হয়েছে')
  }

  if (selected) return <ProttoyonApplicationForm service={selected} council={council} address={address} email={email} website={website} councilLogo={logoData} onClose={() => setSelected('')} notify={notify}/>

  return (
    <section className="module-page prottoyon-page">
      <div className="module-intro"><div><div className="eyebrow"><span className="live-dot"/> প্রত্যয়ন · নাগরিক সেবা</div><h1>প্রত্যয়ন সনদ কেন্দ্র</h1><p>সনদ বেছে নিয়ে আবেদনকারীর তথ্য, ঠিকানা, সনদ-ভিত্তিক বিবরণ ও সংযুক্তিসহ আবেদন কপি তৈরি করুন।</p></div><button className="secondary-button" onClick={() => setShowAdmin((value) => !value)}><SlidersHorizontal size={15}/>{showAdmin ? 'নাগরিক ভিউ' : 'পরিষদ সেটিংস'}</button></div>
      <div className="notice-ticker"><span>নোটিশ</span><p>এটি একটি নাগরিক আবেদন সহায়ক ডেমো; আবেদন ও নমুনা সনদ সরকারি পোর্টালে জমা বা কর্তৃপক্ষ কর্তৃক অনুমোদিত হয় না।</p><span className="notice-date">তகவல்</span></div>
      <div className="prottoyon-toolbar module-card"><div className="council-select"><label>সেবা কর্তৃপক্ষ<select value={council} onChange={(event) => setCouncil(event.target.value)}><option>মডেল ইউনিয়ন পরিষদ</option><option>ডেমো পৌরসভা</option><option>ডেমো সিটি কর্পোরেশন</option></select></label><label>এলাকা অনুসন্ধান<input placeholder="বিভাগ, জেলা, উপজেলা বা ইউনিয়ন"/></label></div><div className="auth-role-switch"><span>প্রবেশের ভূমিকা</span><button className={!showAdmin ? 'chosen' : ''} onClick={() => setShowAdmin(false)}>নাগরিক</button><button className={showAdmin ? 'chosen' : ''} onClick={() => setShowAdmin(true)}>পরিষদ সেটিংস</button></div></div>
      {showAdmin && <div className="admin-demo-panel module-card"><div className="module-card-title"><div><span className="eyebrow">নমুনা টেমপ্লেট সেটিংস</span><h2>পরিষদের তথ্য ও সেবা তালিকা</h2></div><ShieldCheck size={18}/></div><p className="muted-copy">এই প্রোটোটাইপে এসব পরিবর্তন বর্তমান সেশনে থাকে। বাস্তব পরিষদ অনুমোদন, সনদ ইস্যু বা প্রশাসনিক ভূমিকা এতে নেই।</p><div className="admin-fields"><label>নতুন সেবার নাম<div className="inline-field"><input value={customService} onChange={(event) => setCustomService(event.target.value)} placeholder="সেবার নাম লিখুন"/><button className="primary-button" onClick={addService}>সেবা যোগ</button></div></label><label>পরিষদ / প্রতিষ্ঠানের নাম<input value={council} onChange={(event) => setCouncil(event.target.value)}/></label><label>ঠিকানা<input value={address} onChange={(event) => setAddress(event.target.value)}/></label><label>ইমেল<input type="email" value={email} onChange={(event) => setEmail(event.target.value)}/></label><label>ওয়েবসাইট<input value={website} onChange={(event) => setWebsite(event.target.value)}/></label><label>পরিষদ লোগো<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file && (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024)) { notify('PNG, JPG বা WebP লোগো ২ MB-এর মধ্যে দিন'); event.target.value = ''; return } setLogoName(file?.name ?? ''); if (file) { const reader = new FileReader(); reader.onload = () => setLogoData(String(reader.result ?? '')); reader.readAsDataURL(file) } else setLogoData('') }}/><small>{logoName || 'PNG / JPG / WebP · সর্বোচ্চ ২ MB'}</small></label></div></div>}
      {showAdmin && <CouncilApplicationDashboard council={council}/>}
      <div className="certificate-search-row"><div><h2>{showAdmin ? 'সনদ ক্যাটালগ' : 'আপনার প্রয়োজনীয় সনদ খুঁজুন'}</h2><p>{allCertificates.length}+ ধরনের সেবা · নির্বাচন করলে পূর্ণ আবেদন ফরম খুলবে</p></div><label className="module-search"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="সনদের নাম লিখে খুঁজুন"/><span>{visibleCertificates.length}টি</span></label></div>
      <div className="certificate-grid">{visibleCertificates.map((name, index) => <button className="certificate-card" key={`${name}-${index}`} onClick={() => setSelected(name)}><span className="certificate-icon"><Award size={18}/></span><span><b>{name}</b><small>সম্পূর্ণ আবেদন ফরম খুলুন</small></span><FileText size={15}/></button>)}</div>
      {visibleCertificates.length === 0 && <div className="module-empty"><Search size={19}/><b>সনদ পাওয়া যায়নি</b><span>অন্য নামে অনুসন্ধান করুন।</span></div>}
      <div className="module-footnote"><ShieldCheck size={15}/> আবেদন সারাংশ ও নমুনা PDF অ্যাকাউন্টে সংরক্ষণ করা হয়; সরকারি সার্ভারে আবেদন বা সনদ ইস্যু করা হয় না।</div>
    </section>
  )
}
