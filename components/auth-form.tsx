'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Check, KeyRound, Mail, ShieldCheck } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

export function AuthForm() {
  const router = useRouter()
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isPending, setIsPending] = useState(false)
  const [recoveryOpen, setRecoveryOpen] = useState(false)
  const [recoveryEmail, setRecoveryEmail] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsPending(true)

    try {
      const result = mode === 'sign-up'
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password })

      if (result.error) {
        setError('অ্যাকাউন্ট যাচাই করা যায়নি। তথ্যগুলো আবার দেখুন অথবা পরে চেষ্টা করুন।')
        return
      }

      router.replace('/')
      router.refresh()
    } catch {
      setError('এখন সাইন-ইন করা যাচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করুন।')
    } finally {
      setIsPending(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <a className="brand auth-brand" href="/">
          <span className="brand-mark">ন</span>
          <span><strong>Nagorik Seba BD</strong><small>নাগরিক সেবার ডিজিটাল ঠিকানা</small></span>
        </a>
        <div className="auth-heading">
          <span className="auth-icon"><ShieldCheck size={22}/></span>
          <div className="eyebrow">নিরাপদ নাগরিক অ্যাকাউন্ট</div>
          <h1 id="auth-title">{mode === 'sign-in' ? 'আপনার অ্যাকাউন্টে প্রবেশ করুন' : 'নতুন অ্যাকাউন্ট তৈরি করুন'}</h1>
          <p>আপনার আবেদন ও ড্যাশবোর্ড পছন্দগুলো ব্যক্তিগতভাবে সংরক্ষিত থাকবে।</p>
        </div>
        <div className="auth-role-switch" role="group" aria-label="অ্যাকাউন্টের ধরন"><span>অ্যাকাউন্ট</span><button type="button" className="chosen" aria-pressed="true">নাগরিক</button><button type="button" disabled aria-disabled="true" title="প্রশাসক অ্যাকাউন্টে নিরাপদ role provisioning প্রয়োজন">অফিসিয়াল / প্রশাসক</button></div>
        <div className="auth-mode-switch" role="tablist" aria-label="অ্যাকাউন্ট অ্যাকশন">
          <button type="button" role="tab" aria-selected={mode === 'sign-in'} className={mode === 'sign-in' ? 'active' : ''} onClick={() => { setMode('sign-in'); setError(''); setRecoveryOpen(false) }}>সাইন ইন</button>
          <button type="button" role="tab" aria-selected={mode === 'sign-up'} className={mode === 'sign-up' ? 'active' : ''} onClick={() => { setMode('sign-up'); setError(''); setRecoveryOpen(false) }}>অ্যাকাউন্ট খুলুন</button>
        </div>
        <form className="auth-form" onSubmit={submit}>
          {mode === 'sign-up' && <label>আপনার নাম<input required value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="পূর্ণ নাম"/></label>}
          <label>ইমেইল ঠিকানা<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="name@example.com"/></label>
          <label>পাসওয়ার্ড<input required type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'} placeholder="কমপক্ষে ৮ অক্ষর"/></label>
          {mode === 'sign-in' && <button type="button" className="auth-recovery-trigger" aria-expanded={recoveryOpen} onClick={() => { setRecoveryOpen((open) => !open); setRecoveryEmail(email) }}>পাসওয়ার্ড ভুলে গেছেন?</button>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={isPending}>
            {isPending ? 'অপেক্ষা করুন…' : mode === 'sign-in' ? 'সাইন ইন করুন' : 'অ্যাকাউন্ট তৈরি করুন'}
            {!isPending && <KeyRound size={16}/>}
          </button>
        </form>
        {recoveryOpen && <div className="auth-recovery" role="status"><label htmlFor="recovery-email">অ্যাকাউন্টের ইমেইল</label><input id="recovery-email" type="email" autoComplete="email" value={recoveryEmail} onChange={(event) => setRecoveryEmail(event.target.value)} placeholder="name@example.com"/><button type="button" disabled title="ইমেইল delivery provider সংযুক্ত না থাকায় reset link পাঠানো যাচ্ছে না">পুনরুদ্ধার লিংক পাঠান</button><p>পাসওয়ার্ড রিসেট ইমেইল পাঠানোর জন্য Resend সেটআপ প্রয়োজন। কোনো লিংক পাঠানো হয়নি।</p></div>}
        <div className="auth-methods">
          <div><span/>সক্রিয় সাইন-ইন: ইমেইল ও পাসওয়ার্ড<span/></div>
          <div className="auth-method-switch" role="group" aria-label="সাইন-ইন পদ্ধতি"><button type="button" className="selected" aria-pressed="true"><Mail size={14}/> ইমেইল</button><button type="button" disabled title="SMS/OTP provider সংযুক্ত নয়">মোবাইল</button><button type="button" disabled title="সরকারি পরিচয় যাচাই API সংযুক্ত নয়">NID</button><button type="button" disabled title="সরকারি পরিচয় যাচাই API সংযুক্ত নয়">জন্ম নিবন্ধন</button><button type="button" disabled title="Google OAuth সংযুক্ত নয়">Google</button></div>
          <p>বিকল্প লগইন, প্রশাসক অ্যাক্সেস এবং password reset সক্রিয় করতে যথাক্রমে অনুমোদিত পরিচয় provider, role policy ও email delivery সেটআপ প্রয়োজন। এই ফর্মে NID/জন্ম নিবন্ধন নম্বর নেওয়া হয় না।</p>
        </div>
        <div className="auth-footer"><Check size={14}/> পাসওয়ার্ড Better Auth দ্বারা নিরাপদে হ্যাশ করা হয়।</div>
      </section>
    </main>
  )
}
