import { useState } from 'react'
import { Link } from '../../components/Link'
import { AccountLayout } from './AccountLayout'
import { getDemoUser, login } from './accountStore'
import type { User } from './accountStore'

export function LoginPage({ onLogin, signedUp, reset }: { onLogin: (user: User) => void; signedUp: boolean; reset: boolean }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return <AccountLayout title="로그인" description="저장한 장소와 나의 여행기록을 이어서 보세요.">
    <form className="account-form" onSubmit={async (event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      setBusy(true)
      setError('')
      try {
        onLogin(await login(String(data.get('username')), String(data.get('password'))))
      } catch (failure) {
        setError((failure as Error).message)
      } finally {
        setBusy(false)
      }
    }}>
      {signedUp && <p className="success" role="status">가입했어요. 새 아이디로 로그인해 주세요.</p>}
      {reset && <p className="success" role="status">비밀번호를 변경했어요. 새 비밀번호로 로그인해 주세요.</p>}
      <label className="field">아이디<input className="control" name="username" autoComplete="username" maxLength={20} required /></label>
      <label className="field">비밀번호<input className="control" name="password" type="password" autoComplete="current-password" maxLength={64} required /></label>
      <div className="login-links"><Link className="text-link" href="/recover-id">아이디 찾기</Link><Link className="text-link" href="/recover-password">비밀번호 찾기</Link></div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary account-submit" type="submit" disabled={busy}>{busy ? '로그인 중…' : '로그인'}</button>
    </form>
    <p className="account-alternate">처음 오셨나요? <Link className="text-link" href="/signup">회원가입</Link></p>
    <section className="demo-panel">
      <h2>프로토타입 체험</h2>
      <p className="note">가입 없이 여행자와 관리자 화면을 확인할 수 있어요.</p>
      <div className="button-row">
        <button className="button" type="button" onClick={() => {
          try { onLogin(getDemoUser('member')) } catch (failure) { setError((failure as Error).message) }
        }}>여행자로 체험</button>
        <button className="button" type="button" onClick={() => {
          try { onLogin(getDemoUser('admin')) } catch (failure) { setError((failure as Error).message) }
        }}>관리자로 체험</button>
      </div>
    </section>
  </AccountLayout>
}
