'use client'

import { Printer, ShieldCheck } from 'lucide-react'

type CouncilApplication = { id: string; date: string; service: string; applicant: string; status: string; fee: string; present: string; permanent: string; heirs: string; attachments: string }

const demoApplications: CouncilApplication[] = [
  { id: 'PT-2026-00142', date: '০২ ডিসেম্বর ২০২৬', service: 'উত্তরাধিকার সনদ', applicant: 'নমুনা নাগরিক ০১', status: 'পর্যালোচনাধীন · ডেমো', fee: 'প্রযোজ্য নয়', present: 'ডেমো ওয়ার্ড ০২, ঢাকা', permanent: 'নমুনা গ্রাম, ঢাকা', heirs: 'নমুনা উত্তরাধিকারী ০১ · পুত্র; নমুনা উত্তরাধিকারী ০২ · কন্যা', attachments: 'নমুনা পরিচয়পত্র.pdf · ঠিকানার প্রমাণ.jpg' },
  { id: 'PT-2026-00141', date: '০১ ডিসেম্বর ২০২৬', service: 'নাগরিকত্ব সনদ', applicant: 'নমুনা নাগরিক ০২', status: 'অসম্পূর্ণ · ডেমো', fee: 'প্রযোজ্য নয়', present: 'নমুনা মহল্লা ০১, চট্টগ্রাম', permanent: 'ডেমো গ্রাম, কুমিল্লা', heirs: 'প্রযোজ্য নয়', attachments: 'নমুনা আবেদনপত্র.pdf' },
]

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)
}

export function CouncilApplicationDashboard({ council }: { council: string }) {
  function printApplication(application: CouncilApplication) {
    const printWindow = window.open('', '_blank', 'width=900,height=700')
    if (!printWindow) return
    printWindow.opener = null
    const fields: [string, string][] = [['আবেদন আইডি', application.id], ['আবেদনের তারিখ', application.date], ['সেবা', application.service], ['আবেদনকারী', application.applicant], ['অবস্থা', application.status], ['ফি', application.fee], ['বর্তমান ঠিকানা', application.present], ['স্থায়ী ঠিকানা', application.permanent], ['পরিবার / উত্তরাধিকারী', application.heirs], ['সংযুক্তি', application.attachments]]
    printWindow.document.write(`<!doctype html><html lang="bn"><meta charset="utf-8"><title>${escapeHtml(application.service)} · আবেদন পত্র</title><style>@page{size:A4;margin:18mm}body{font-family:Arial,sans-serif;color:#20352d;line-height:1.6}header{text-align:center;border-bottom:2px solid #17815b;padding:0 0 12px}h1{font-size:23px;margin:4px}h2{font-size:18px;margin:22px 0 8px}p{margin:2px;color:#63736a}table{width:100%;border-collapse:collapse;margin-top:18px}td{border:1px solid #dbe5df;padding:9px;vertical-align:top}td:first-child{width:32%;font-weight:bold;background:#f2f7f4}.notice{margin-top:18px;color:#765d20;font-size:12px}@media print{button{display:none}}</style><body><header><h1>${escapeHtml(council)}</h1><p>সেবা কর্তৃপক্ষ · নমুনা ড্যাশবোর্ড</p></header><h2>${escapeHtml(application.service)} · আবেদন পত্র</h2><table>${fields.map(([label, value]) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`).join('')}</table><p class="notice">ডেমো আবেদন পত্র — সরকারি নথি, অনুমোদন বা সনদ নয়।</p><button onclick="window.print()">প্রিন্ট / PDF</button></body></html>`)
    printWindow.document.close()
  }

  return <section className="council-dashboard module-card" aria-labelledby="council-dashboard-title"><div className="module-card-title"><div><span className="eyebrow">Admin Dashboard · কেবল ডেমো</span><h2 id="council-dashboard-title">সেবা কর্তৃপক্ষের আবেদনসমূহ</h2></div><ShieldCheck size={18}/></div><p className="muted-copy">নমুনা আবেদন দিয়ে Applicant ID, তারিখ, সেবা, অবস্থা, ফি, ঠিকানা, পরিবার/উত্তরাধিকারী ও সংযুক্তি দেখানো হচ্ছে। কোনো বাস্তব আবেদন বা নাগরিকের তথ্য এখানে নেই।</p><div className="council-table-scroll"><table><thead><tr><th>Applicant ID / তারিখ</th><th>সেবা / আবেদনকারী</th><th>অবস্থা / ফি</th><th>বর্তমান ঠিকানা</th><th>স্থায়ী ঠিকানা</th><th>পরিবার / উত্তরাধিকারী</th><th>সংযুক্তি</th><th>প্রিন্ট</th></tr></thead><tbody>{demoApplications.map((application) => <tr key={application.id}><td><b>{application.id}</b><small>{application.date}</small></td><td>{application.service}<small>{application.applicant}</small></td><td>{application.status}<small>ফি: {application.fee}</small></td><td>{application.present}</td><td>{application.permanent}</td><td>{application.heirs}</td><td>{application.attachments}</td><td><button className="secondary-button" type="button" onClick={() => printApplication(application)} aria-label={`${application.id} আবেদন পত্র প্রিন্ট`}><Printer size={15}/> আবেদন পত্র</button></td></tr>)}</tbody></table></div><style jsx global>{`.council-dashboard{min-width:0}.council-table-scroll{overflow:auto;margin-top:14px}.council-table-scroll table{width:100%;min-width:1120px;border-collapse:collapse;font-size:10px}.council-table-scroll th,.council-table-scroll td{padding:9px;border:1px solid #e4ebe7;text-align:left;vertical-align:top;line-height:1.55}.council-table-scroll th{background:#f2f7f4;color:#426354;white-space:nowrap}.council-table-scroll td{max-width:190px;overflow-wrap:anywhere;color:#52695e}.council-table-scroll td b,.council-table-scroll td small{display:block}.council-table-scroll td small{margin-top:4px;color:#839189;font-size:9px}`}</style></section>
}
