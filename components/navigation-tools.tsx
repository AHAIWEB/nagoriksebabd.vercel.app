'use client'

import { useMemo, useState } from 'react'
import { ArrowRight, ChevronDown, ExternalLink, FileText, Globe2, Pencil, Plus, Search, Trash2, Wrench, X } from 'lucide-react'

type Notify = (message: string) => void
type MenuGroup = 'menubar' | 'bdtools' | 'services'
type MenuItem = { id: string; group: MenuGroup; level: number; parent: string; name: string; nameEn: string; url: string }
type ToolLink = { id: string; category: string; title: string; titleEn: string; url: string; group: 'bdtools' | 'services'; level: number }
type Category = { title: string; icon: string; url: string }

const officialLinks = [
  { title: 'ইউনিয়ন পরিষদ', icon: '01', url: 'https://vcmis-villagecourts.org', links: [['জন্ম ও মৃত্যু নিবন্ধন', 'https://bdris.gov.bd'], ['ওয়ারিশ সনদ', 'https://prottoyon.live'], ['নাগরিক সনদ', 'https://prottoyon.live'], ['হোল্ডিং ট্যাক্স', 'https://bangladesh.gov.bd'], ['ট্রেড লাইসেন্স', 'https://bangladesh.gov.bd']] },
  { title: 'সরকারি পোর্টাল', icon: '02', url: 'https://bangladesh.gov.bd', links: [['জাতীয় তথ্য বাতায়ন', 'https://bangladesh.gov.bd'], ['জেলা ও উপজেলা পোর্টাল', 'https://bangladesh.gov.bd'], ['মন্ত্রণালয় ও অধিদপ্তর', 'https://bangladesh.gov.bd']] },
  { title: 'নাগরিক সেবা', icon: '03', url: 'https://services.nidw.gov.bd', links: [['জাতীয় পরিচয়পত্র সেবা', 'https://services.nidw.gov.bd'], ['প্রত্যয়ন সনদ', 'https://prottoyon.live'], ['জন্ম নিবন্ধন', 'https://bdris.gov.bd']] },
  { title: 'ভূমি ও রাজস্ব', icon: '04', url: 'https://land.gov.bd', links: [['ভূমি সেবা', 'https://land.gov.bd'], ['খতিয়ান ও মৌজা ম্যাপ', 'https://land.gov.bd'], ['ই-নামজারি ও ভূমি উন্নয়ন কর', 'https://land.gov.bd']] },
  { title: 'মানবসম্পদ', icon: '05', url: 'https://bangladesh.gov.bd', links: [['সরকারি চাকরি ও নিয়োগ', 'https://bangladesh.gov.bd'], ['শিক্ষা ও বৃত্তি', 'https://bangladesh.gov.bd'], ['স্বাস্থ্যসেবা', 'https://bangladesh.gov.bd']] },
  { title: 'জননিরাপত্তা ও কল্যাণ', icon: '06', url: 'https://dwavwb.gov.bd', links: [['মহিলা ও শিশু বিষয়ক সেবা', 'https://dwavwb.gov.bd'], ['গ্রাম আদালত', 'https://vcmis-villagecourts.org'], ['সামাজিক সুরক্ষা ও কল্যাণ', 'https://dwavwb.gov.bd']] },
] as const

const initialItems: MenuItem[] = [
  { id: 'm1', group: 'menubar', level: 1, parent: '', name: 'ড্যাশবোর্ড', nameEn: 'Dashboard', url: 'https://bangladesh.gov.bd' },
  { id: 'm2', group: 'menubar', level: 1, parent: '', name: 'অনলাইন সেবা', nameEn: 'Online Services', url: 'https://bangladesh.gov.bd' },
  { id: 'm3', group: 'menubar', level: 1, parent: '', name: 'বিডি টুলস', nameEn: 'BD Tools', url: 'https://land.gov.bd' },
  { id: 'm4', group: 'menubar', level: 2, parent: 'm3', name: 'নাগরিক সেবা', nameEn: 'Citizen Services', url: 'https://services.nidw.gov.bd' },
  { id: 'm5', group: 'menubar', level: 3, parent: 'm4', name: 'জন্ম নিবন্ধন', nameEn: 'Birth Registration', url: 'https://bdris.gov.bd' },
  { id: 'm6', group: 'menubar', level: 4, parent: 'm5', name: 'নতুন আবেদন', nameEn: 'New Application', url: 'https://bdris.gov.bd' },
  { id: 'b1', group: 'bdtools', level: 1, parent: '', name: 'ভূমি ও রাজস্ব', nameEn: 'Land and Revenue', url: 'https://land.gov.bd' },
  { id: 'b2', group: 'bdtools', level: 2, parent: 'b1', name: 'খতিয়ান অনুসন্ধান', nameEn: 'Land Record Search', url: 'https://land.gov.bd' },
  ...officialLinks.map((category, index) => ({ id: `s${index + 1}`, group: 'services' as const, level: 1, parent: '', name: category.title, nameEn: category.title, url: category.url })),
]
const groups: { id: MenuGroup; label: string }[] = [{ id: 'menubar', label: 'মেনুবার' }, { id: 'bdtools', label: 'বিডি টুলস' }, { id: 'services', label: 'সব সেবা টুলস' }]
const levels = ['Main', 'Sub', 'Mini', 'Micro']
const initialToolLinks: ToolLink[] = officialLinks.flatMap((category, index) => category.links.map(([title, url], linkIndex) => ({ id: `tool-${index}-${linkIndex}`, category: category.title, title, titleEn: title, url, group: index === 3 ? 'bdtools' : 'services', level: 2 })))

export function NavigationManager({ notify }: { notify: Notify }) {
  const [items, setItems] = useState(initialItems)
  const [group, setGroup] = useState<MenuGroup>('menubar')
  const [name, setName] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [url, setUrl] = useState('')
  const [level, setLevel] = useState(1)
  const [parent, setParent] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const visibleItems = useMemo(() => items.filter((item) => item.group === group), [group, items])
  const parentItems = items.filter((item) => item.group === group && item.level === level - 1)
  function resetForm() { setName(''); setNameEn(''); setUrl(''); setLevel(1); setParent(''); setEditing(null) }
  function saveItem() {
    const label = name.trim()
    if (!label || !/^https:\/\//i.test(url.trim())) { notify('বাংলা শিরোনাম এবং https:// দিয়ে শুরু হওয়া URL দিন'); return }
    if (level > 1 && !parent) { notify('এই স্তরের জন্য একটি parent menu নির্বাচন করুন'); return }
    const item = { name: label, nameEn: nameEn.trim() || label, url: url.trim(), group, level, parent }
    if (editing) { setItems((current) => current.map((entry) => entry.id === editing ? { ...entry, ...item } : entry)); notify('মেনু আইটেম আপডেট হয়েছে') }
    else { setItems((current) => [...current, { id: `menu-${Date.now()}`, ...item }]); notify('নতুন মেনু আইটেম যোগ হয়েছে') }
    resetForm()
  }
  function editItem(item: MenuItem) { setEditing(item.id); setName(item.name); setNameEn(item.nameEn); setUrl(item.url); setGroup(item.group); setLevel(item.level); setParent(item.parent) }
  function removeItem(item: MenuItem) { const descendants = new Set<string>([item.id]); let changed = true; while (changed) { changed = false; items.forEach((entry) => { if (descendants.has(entry.parent) && !descendants.has(entry.id)) { descendants.add(entry.id); changed = true } }) } setItems((current) => current.filter((entry) => !descendants.has(entry.id))); if (editing === item.id) resetForm(); notify('আইটেম এবং এর অধীনস্থ আইটেম মুছে ফেলা হয়েছে') }
  return <section className="module-page">
    <div className="module-intro"><div><div className="eyebrow">প্রশাসন · মেনু কনফিগারেশন</div><h1>৪-স্তরের নেভিগেশন ম্যানেজার</h1><p>Main, Sub, Mini, Micro মেনু এবং তাদের গন্তব্য URL পরিচালনা করুন।</p></div><span className="module-chip">Main → Sub → Mini → Micro</span></div>
    <div className="module-alert"><Wrench size={17}/><span><b>লিংক ম্যানেজার</b> · প্রতিটি আইটেমের URL নতুন ট্যাবে খুলবে।</span></div>
    <div className="manager-layout">
      <div className="module-card manager-form"><div className="module-card-title"><div><span className="eyebrow">আইটেম কনফিগার</span><h2>{editing ? 'মেনু সম্পাদনা' : 'নতুন আইটেম যোগ করুন'}</h2></div><Plus size={18}/></div>
        <label>মেনু গ্রুপ<select value={group} onChange={(event) => { setGroup(event.target.value as MenuGroup); setParent('') }}>{groups.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label>
        <label>Level<select value={level} onChange={(event) => { setLevel(Number(event.target.value)); setParent('') }}>{levels.map((value, index) => <option value={index + 1} key={value}>{value}</option>)}</select></label>
        <label>Parent Category<select value={parent} onChange={(event) => setParent(event.target.value)}><option value="">{level === 1 ? 'কোনো Parent নেই' : 'Parent নির্বাচন করুন'}</option>{parentItems.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Title (বাংলা)<input value={name} onChange={(event) => setName(event.target.value)} placeholder="বাংলা শিরোনাম"/></label>
        <label>Title (English)<input value={nameEn} onChange={(event) => setNameEn(event.target.value)} placeholder="English title"/></label>
        <label>Target URL<input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://..."/></label>
        <div className="module-actions">{editing && <button className="secondary-button" onClick={resetForm}>বাতিল</button>}<button className="primary-button" onClick={saveItem} disabled={!name.trim() || !url.trim()}>{editing ? <Pencil size={15}/> : <Plus size={15}/>} {editing ? 'আপডেট' : 'যোগ করুন'}</button></div>
      </div>
      <div className="module-card menu-list-card"><div className="module-card-title"><div><span className="eyebrow">বর্তমান কাঠামো</span><h2>{groups.find((item) => item.id === group)?.label}</h2></div><span className="module-count">{visibleItems.length}টি</span></div><div className="group-switcher" role="tablist" aria-label="মেনু গ্রুপ">{groups.map((item) => <button key={item.id} role="tab" aria-selected={group === item.id} className={group === item.id ? 'selected' : ''} onClick={() => { setGroup(item.id); resetForm() }}>{item.label}</button>)}</div>
        <div className="menu-records">{visibleItems.map((item) => <div className="menu-record" key={item.id} style={{ paddingLeft: `${12 + (item.level - 1) * 18}px` }}><span className="menu-level">L{item.level}</span><span className="menu-record-name"><b>{item.name}</b><small>{levels[item.level - 1]} · <a href={item.url} target="_blank" rel="noopener noreferrer">{item.url}</a></small></span><a className="menu-open-link" href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`${item.name} খুলুন`}><ExternalLink size={14}/></a><button aria-label={`${item.name} সম্পাদনা`} title="সম্পাদনা" onClick={() => editItem(item)}><Pencil size={14}/></button><button aria-label={`${item.name} মুছুন`} title="মুছুন" onClick={() => removeItem(item)}><Trash2 size={14}/></button></div>)}</div>
      </div>
    </div>
  </section>
}

export function ToolsDirectory({ notify }: { notify: Notify }) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<'bdtools' | 'services'>('bdtools')
  const [links, setLinks] = useState(initialToolLinks)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [level, setLevel] = useState(2)
  const [category, setCategory] = useState('')
  const [title, setTitle] = useState('')
  const [titleEn, setTitleEn] = useState('')
  const [url, setUrl] = useState('')
  const normalized = query.trim().toLocaleLowerCase('bn')
  const currentLinks = links.filter((item) => item.group === group)
  const filtered = officialLinks.map((entry) => ({ ...entry, links: currentLinks.filter((item) => item.category === entry.title && (!normalized || `${item.category} ${item.title} ${item.titleEn}`.toLocaleLowerCase('bn').includes(normalized))) })).filter((entry) => (!normalized || `${entry.title} ${entry.links.map((item) => item.title).join(' ')}`.toLocaleLowerCase('bn').includes(normalized)) && (entry.links.length > 0 || currentLinks.some((item) => item.category === entry.title)))
  const resetModal = () => { setModalOpen(false); setEditing(null); setLevel(2); setCategory(''); setTitle(''); setTitleEn(''); setUrl('') }
  const startAdd = (categoryTitle?: string) => { setEditing(null); setLevel(2); setCategory(categoryTitle ?? officialLinks[0].title); setTitle(''); setTitleEn(''); setUrl(''); setModalOpen(true) }
  const editLink = (item: ToolLink) => { setEditing(item.id); setLevel(item.level); setCategory(item.category); setTitle(item.title); setTitleEn(item.titleEn); setUrl(item.url); setModalOpen(true) }
  const saveLink = () => { if (!title.trim() || !category || !/^https:\/\//i.test(url.trim())) { notify('শিরোনাম, Parent Category এবং সঠিক https:// URL আবশ্যক'); return } const update = { title: title.trim(), titleEn: titleEn.trim() || title.trim(), category, url: url.trim(), group, level }; if (editing) setLinks((items) => items.map((item) => item.id === editing ? { ...item, ...update } : item)); else setLinks((items) => [...items, { id: `tool-${Date.now()}`, ...update }]); notify(editing ? 'লিংক আপডেট হয়েছে' : 'নতুন লিংক যোগ হয়েছে'); resetModal() }
  const removeLink = (item: ToolLink) => { setLinks((items) => items.filter((entry) => entry.id !== item.id)); notify(`${item.title} মুছে ফেলা হয়েছে`) }
  const resultCount = filtered.reduce((total, item) => total + item.links.length, 0)
  return <section className="module-page">
    <div className="module-intro"><div><div className="eyebrow">বিডি টুলস · সব সেবা</div><h1>বাংলাদেশ সেবা টুলস</h1><p>সরকারি সেবার লিংক খুঁজুন, খুলুন এবং প্রয়োজনমতো পরিচালনা করুন।</p></div><span className="module-chip"><Globe2 size={14}/> {resultCount}টি কার্যকর লিংক</span></div>
    <div className="tool-directory-toolbar"><div className="group-switcher" role="tablist" aria-label="টুলস বিভাগ"><button role="tab" aria-selected={group === 'bdtools'} className={group === 'bdtools' ? 'selected' : ''} onClick={() => setGroup('bdtools')}>বিডি টুলস</button><button role="tab" aria-selected={group === 'services'} className={group === 'services' ? 'selected' : ''} onClick={() => setGroup('services')}>সব সেবা টুলস</button></div><button className="primary-button" onClick={() => startAdd()}><Plus size={15}/> নতুন লিংক/টুলস যোগ করুন</button></div>
    <label className="module-search"><Search size={17}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="সেবা বা বিভাগ লিখে খুঁজুন"/><span>{resultCount} ফলাফল</span></label>
    <div className="tool-category-grid">{filtered.map((entry) => <article className="module-card tool-category" key={entry.title}><div className="tool-category-head"><span className="tool-category-index">{entry.icon}</span><div><a className="tool-category-title" href={entry.url} target="_blank" rel="noopener noreferrer"><h2>{entry.title}</h2><ExternalLink size={13}/></a><small>{entry.links.length}টি সেবা</small></div><a className="category-open" href={entry.url} target="_blank" rel="noopener noreferrer" aria-label={`${entry.title} খুলুন`}><ChevronDown size={16}/></a></div><div className="tool-link-list">{entry.links.map((item) => <div className="tool-link-row" key={item.id}><a href={item.url} target="_blank" rel="noopener noreferrer"><span><FileText size={15}/>{item.title}</span><ArrowRight size={14}/></a><button aria-label={`${item.title} সম্পাদনা`} title="সম্পাদনা" onClick={() => editLink(item)}><Pencil size={13}/></button><button aria-label={`${item.title} মুছুন`} title="মুছুন" onClick={() => removeLink(item)}><Trash2 size={13}/></button></div>)}<button className="category-add-link" onClick={() => startAdd(entry.title)}><Plus size={13}/> এই বিভাগে লিংক যোগ করুন</button></div></article>)}</div>
    {filtered.length === 0 && <div className="module-empty"><Search size={20}/><b>মিল পাওয়া যায়নি</b><span>অন্য শব্দ দিয়ে খুঁজে দেখুন।</span></div>}
    {modalOpen && <div className="tool-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) resetModal() }}><section className="tool-modal" role="dialog" aria-modal="true" aria-labelledby="tool-modal-title"><div className="tool-modal-head"><div><span className="eyebrow">{group === 'bdtools' ? 'বিডি টুলস' : 'সব সেবা টুলস'}</span><h2 id="tool-modal-title">{editing ? 'লিংক সম্পাদনা' : 'নতুন লিংক/টুলস যোগ করুন'}</h2></div><button className="modal-close" aria-label="বন্ধ করুন" onClick={resetModal}><X size={18}/></button></div><div className="tool-modal-fields"><label>Level<select value={level} onChange={(event) => setLevel(Number(event.target.value))}>{levels.map((value, index) => <option value={index + 1} key={value}>{value}</option>)}</select></label><label>Parent Category<select value={category} onChange={(event) => setCategory(event.target.value)}>{officialLinks.map((item) => <option key={item.title} value={item.title}>{item.title}</option>)}</select></label><label>Title (বাংলা)<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="বাংলা শিরোনাম" autoFocus/></label><label>Title (English)<input value={titleEn} onChange={(event) => setTitleEn(event.target.value)} placeholder="English title"/></label><label className="tool-modal-full">Target URL<input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://..."/></label></div><div className="module-actions"><button className="secondary-button" onClick={resetModal}>বাতিল</button><button className="primary-button" onClick={saveLink} disabled={!title.trim() || !url.trim()}>{editing ? <Pencil size={15}/> : <Plus size={15}/>} {editing ? 'আপডেট করুন' : 'যোগ করুন'}</button></div></section></div>}
  </section>
}
