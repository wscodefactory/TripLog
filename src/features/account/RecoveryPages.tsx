import { useState } from 'react'
import { Link } from '../../components/Link'
import { navigate } from '../../lib/router'
import { AccountLayout } from './AccountLayout'
import { confirmedPassword, IdentityFields, identityFrom, PasswordFields } from './AccountFields'
import { canReset, findUsernames, requestReset, resetPassword } from './accountStore'

function BackToLogin() {
  return <Link className="text-link account-back" href="/login">로그인으로 돌아가기</Link>
}

export function RecoveryPage({ mode }: { mode: 'id' | 'password' }) {
  const [ids, setIds] = useState<string[] | null>(null)
  const [resetLink, setResetLink] = useState<string | null>(null)
  const [error, setError] = useState('')
  const isPassword = mode === 'password'
  return <AccountLayout title={isPassword ? '비밀번호 찾기' : '아이디 찾기'}
    description={isPassword ? '가입할 때 입력한 정보로 변경 링크를 요청하세요.' : '가입할 때 입력한 정보로 아이디를 확인하세요.'}>
    <form className="account-form" onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      setError('')
      setResetLink(null)
      setIds(null)
      try {
        if (isPassword) {
          const url = requestReset({ ...identityFrom(data), email: String(data.get('email')) })
          if (!url) throw new Error('입력한 정보와 일치하는 계정을 찾지 못했어요.')
          setResetLink(url)
        } else {
          const results = findUsernames(identityFrom(data))
          if (!results.length) throw new Error('입력한 정보와 일치하는 계정을 찾지 못했어요.')
          setIds(results)
        }
      } catch (failure) {
        setError((failure as Error).message)
      }
    }}>
      <IdentityFields />
      {isPassword && <label className="field">이메일<input className="control" name="email" type="email" autoComplete="email" required /></label>}
      {error && <p role="alert" className="error">{error}</p>}
      <button className="button primary account-submit" type="submit">{isPassword ? '비밀번호 변경 링크 요청' : '아이디 확인'}</button>
    </form>
    {ids && <p className="notice recovery-result" role="status">가입한 아이디 <strong>{ids.join(', ')}</strong></p>}
    {resetLink && <div className="notice recovery-result">
      <p role="status">체험용 링크를 만들었어요. 이메일 발송 기능은 아직 연결 전이에요.</p>
      <Link className="text-link" href={resetLink}>비밀번호 변경 화면 열기</Link>
      <p>링크는 15분 동안 이 브라우저에서 한 번 사용할 수 있어요.</p>
    </div>}
    <BackToLogin />
  </AccountLayout>
}

export function ResetPasswordPage({ token }: { token: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return <AccountLayout title="비밀번호 변경" description="앞으로 로그인에 사용할 새 비밀번호를 입력해 주세요.">
    {canReset(token) ? <form className="account-form" onSubmit={async (event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      setError('')
      setBusy(true)
      try {
        await resetPassword(token, confirmedPassword(data))
        navigate('/login?reset=1')
      } catch (failure) {
        setError((failure as Error).message)
      } finally {
        setBusy(false)
      }
    }}>
      <PasswordFields reset />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary account-submit" type="submit" disabled={busy}>{busy ? '변경 중…' : '비밀번호 변경'}</button>
    </form> : <div className="account-form">
      <p className="error" role="alert">링크가 만료됐거나 이미 사용되었어요.</p>
      <Link className="button primary" href="/recover-password">새 링크 요청</Link>
    </div>}
    <BackToLogin />
  </AccountLayout>
}
