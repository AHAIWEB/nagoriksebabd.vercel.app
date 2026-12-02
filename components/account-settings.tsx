'use client'

import { useState, type Dispatch, type SetStateAction } from 'react'
import { Bell, Check, CircleHelp, History, Languages, LayoutGrid, Mail, Save, ShieldCheck, UserRound, Wallet } from 'lucide-react'
import { saveDashboardSettings } from '@/app/actions/settings'
import type { DashboardSettings } from '@/lib/dashboard-settings-types'

const widgetOptions = [
  { id: 'applications', label: 'আবেদন সারাংশ' },
  { id: 'services', label: 'জনপ্রিয় সেবা' },
  { id: 'notifications', label: 'নোটিফিকেশন' },
  { id: 'certificates', label: 'প্রত্যয়ন সনদ' },
  { id: 'voters', label: 'ভোটার ডেমো' },
  { id: 'official', label: 'অফিশিয়াল পোর্টাল শর্টকাট' },
]

export function AccountSettings({ userName, userEmail, settings, setSettings, notify }: { userName: string; userEmail: string; settings: DashboardSettings; setSettings: Dispatch<SetStateAction<DashboardSettings>>; notify: (message: string) => void }) {
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [activeTab, setActiveTab] = useState<'profile' | 'balance' | 'activity' | 'notifications' | 'settings' | 'support'>('profile')

  async function save() {
    setSaving(true)
    setSaved(false)
    try {
      const result = await saveDashboardSettings(settings)
      setSettings(result)
      setSaved(true)
      notify('ড্যাশবোর্ড পছন্দগুলো নিরাপদে সংরক্ষিত হয়েছে')
    } catch {
      notify('সেটিংস সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।')
    } finally {
      setSaving(false)
    }
  }

  function toggleWidget(widget: string) {
    setSettings((current) => ({ ...current, widgets: current.widgets.includes(widget) ? current.widgets.filter((item) => item !== widget) : [...current.widgets, widget] }))
    setSaved(false)
  }

  const tabs = [
    { id: 'profile' as const, label: 'আমার প্রোফাইল', icon: UserRound },
    { id: 'balance' as const, label: 'অ্যাকাউন্ট ব্যালেন্স', icon: Wallet },
    { id: 'activity' as const, label: 'লেনদেন ও কার্যকলাপ', icon: History },
    { id: 'notifications' as const, label: 'নোটিফিকেশন', icon: Bell },
    { id: 'settings' as const, label: 'অ্যাপ সেটিংস', icon: LayoutGrid },
    { id: 'support' as const, label: 'সহায়তা ও সাপোর্ট', icon: CircleHelp },
  ]

  return (
    <section className="module-page">
      <div className="module-intro"><div><div className="eyebrow">ব্যক্তিগত অ্যাকাউন্ট</div><h1>আমার অ্যাকাউন্ট</h1><p>প্রোফাইল, ডেমো ব্যালেন্স, কার্যকলাপ এবং ড্যাশবোর্ড পছন্দগুলো পরিচালনা করুন।</p></div><span className="module-chip"><ShieldCheck size={14}/> নিরাপদ সেশন</span></div>
      <div className="account-layout">
        <nav className="module-card account-tabs" aria-label="অ্যাকাউন্ট বিভাগ">{tabs.map(({ id, label, icon: Icon }) => <button key={id} className={activeTab === id ? 'active' : ''} onClick={() => setActiveTab(id)}><Icon size={16}/>{label}</button>)}</nav>
        <div className="module-card account-content">
          {activeTab === 'profile' && <><div className="module-card-title"><div><span className="eyebrow">ব্যবহারকারী পরিচিতি</span><h2>আমার প্রোফাইল</h2></div><UserRound size={18}/></div><div className="profile-summary"><span className="profile-large">{userName.trim().charAt(0) || 'ন'}</span><div><b>{userName || 'নাগরিক ব্যবহারকারী'}</b><small>ইমেইল ও পাসওয়ার্ড অ্যাকাউন্ট</small></div><span className="verified-pill"><Check size={12}/> সেশন সক্রিয়</span></div><div className="profile-fields"><label>নাম<input value={userName} readOnly/></label><label>ইমেইল<input value={userEmail} readOnly/></label></div><p className="muted-copy">ফোন, Google, NID এবং জন্ম নিবন্ধন দিয়ে লগইন চালু করতে নির্ভরযোগ্য identity provider/API সংযোগ আবশ্যক। এই প্রোটোটাইপ কোনো পরিচয় নম্বর সংগ্রহ করে না।</p></>}
          {activeTab === 'balance' && <><div className="module-card-title"><div><span className="eyebrow">ডেমো অ্যাকাউন্ট</span><h2>একাউন্ট ব্যালেন্স</h2></div><Wallet size={18}/></div><div className="balance-card"><small>নমুনা ব্যালেন্স · বাস্তব অর্থ নয়</small><b>৳ ১,২৫০.০০</b><span>ডেমো ওয়ালেট · কোনো পেমেন্ট সংযুক্ত নয়</span></div><div className="transaction-list"><div><span><b>সেবা ক্রেডিট যোগ</b><small>ডেমো এন্ট্রি · ২৮ মে, ২০২৬</small></span><strong>+ ৳ ৫০০</strong></div><div><span><b>সনদ আবেদন ফি</b><small>ডেমো এন্ট্রি · ২২ মে, ২০২৬</small></span><strong className="negative">− ৳ ৫০</strong></div><div><span><b>স্বাগত ক্রেডিট</b><small>ডেমো এন্ট্রি · ১৯ মে, ২০২৬</small></span><strong>+ ৳ ৮০০</strong></div></div></>}
          {activeTab === 'activity' && <><div className="module-card-title"><div><span className="eyebrow">অ্যাকাউন্ট ট্রেইল</span><h2>লেনদেনের ইতিহাস ও কার্যকলাপ লগ</h2></div><History size={18}/></div><div className="activity-list">{[['সাইন ইন সম্পন্ন', 'আজ · বর্তমান সেশন', 'নিরাপত্তা'], ['নাগরিক সেবা তালিকা দেখা হয়েছে', 'গতকাল · ১০:৪২', 'ড্যাশবোর্ড'], ['সনদ ক্যাটালগ খোলা হয়েছে', '২৮ মে, ২০২৬ · ১৪:18', 'প্রত্যয়ন']].map(([title, time, category]) => <div key={title}><span className="activity-dot"/><span><b>{title}</b><small>{time}</small></span><em>{category}</em></div>)}</div><p className="muted-copy">উপরের কার্যকলাপ উদাহরণ; শুধুমাত্র নিরাপদ লগইন সেশনটি বাস্তব।</p></>}
          {activeTab === 'notifications' && <><div className="module-card-title"><div><span className="eyebrow">আপডেট</span><h2>নোটিফিকেশন</h2></div><Bell size={18}/></div><div className="notification-list"><article><span className="notification-icon"><Check size={15}/></span><div><b>নিরাপদ সাইন-ইন সক্রিয়</b><p>আপনার ইমেইল অ্যাকাউন্ট দিয়ে সেশন শুরু হয়েছে।</p><small>এখন</small></div></article><article><span className="notification-icon"><Mail size={15}/></span><div><b>সেবা ক্যাটালগ আপডেট</b><p>ডেমো ক্যাটালগে নাগরিক সেবা বিভাগ যোগ করা হয়েছে।</p><small>গতকাল</small></div></article></div></>}
          {activeTab === 'settings' && <><div className="module-card-title"><div><span className="eyebrow">ব্যক্তিগত পছন্দ</span><h2>অ্যাপ্লিকেশন সেটিংস</h2></div><LayoutGrid size={18}/></div><div className="settings-field-grid"><label><span><Languages size={15}/> ভাষা</span><select value={settings.language} onChange={(event) => { setSettings((current) => ({ ...current, language: event.target.value as DashboardSettings['language'] })); setSaved(false) }}><option value="bn">বাংলা</option><option value="en">English</option></select></label><label><span>থিম</span><select value={settings.theme} onChange={(event) => { setSettings((current) => ({ ...current, theme: event.target.value as DashboardSettings['theme'] })); setSaved(false) }}><option value="light">হালকা</option><option value="dark">গাঢ়</option></select></label></div><div className="widget-setting"><div><b>ড্যাশবোর্ড উইজেট</b><small>আপনার পছন্দের বিভাগগুলো নির্বাচন করুন</small></div>{widgetOptions.map((widget) => <label key={widget.id}><input type="checkbox" checked={settings.widgets.includes(widget.id)} onChange={() => toggleWidget(widget.id)}/>{widget.label}</label>)}</div><div className="module-actions"><span className="save-status">{saved ? <><Check size={14}/> সংরক্ষিত</> : 'পরিবর্তন সংরক্ষণ করুন'}</span><button className="primary-button" onClick={save} disabled={saving}>{saving ? 'সংরক্ষণ হচ্ছে…' : <><Save size={15}/> সংরক্ষণ</>}</button></div></>}
          {activeTab === 'support' && <><div className="module-card-title"><div><span className="eyebrow">সহায়তা ডেস্ক</span><h2>সহায়তা ও সাপোর্ট</h2></div><CircleHelp size={18}/></div><div className="support-panel"><b>আমরা কীভাবে সাহায্য করতে পারি?</b><p>সেবা ব্যবহারের আগে সংশ্লিষ্ট সরকারি কর্তৃপক্ষের অফিসিয়াল নির্দেশনা যাচাই করুন। ডেমো পোর্টাল থেকে কোনো সরকারি দপ্তরে আবেদন জমা হয় না।</p><a href="mailto:support@nagarikseba.example">support@nagarikseba.example</a></div><div className="support-links"><button onClick={() => notify('ব্যবহার নির্দেশিকা ডেমোতে উপলভ্য নয়')}>ব্যবহার নির্দেশিকা</button><button onClick={() => notify('গোপনীয়তা নীতির ডেমো বিভাগ')}>গোপনীয়তা ও নিরাপত্তা</button></div></>}
        </div>
      </div>
    </section>
  )
}
