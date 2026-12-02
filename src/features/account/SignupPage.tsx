import { useState } from 'react'
import { Link } from '../../components/Link'
import { navigate } from '../../lib/router'
import { AccountLayout } from './AccountLayout'
import { confirmedPassword, IdentityFields, identityFrom, PasswordFields } from './AccountFields'
import { available, register, validEmail, validUsername } from './accountStore'

type CheckedField = 'username' | 'email'
const validation = {
  username: { label: '아이디', check: validUsername, hint: '영문, 숫자, 밑줄 4~20자로 입력해 주세요.', taken: '이미 사용 중인 아이디예요.' },
  email: { label: '이메일', check: validEmail, hint: '이메일 주소 형식을 확인해 주세요.', taken: '이미 등록된 이메일이에요.' },
}

function DuplicateCheck({ field, value, checked, onChange, onCheck }: {
  field: CheckedField; value: string; checked: boolean; onChange: (value: string) => void; onCheck: () => void
}) {
  const { label } = validation[field]
  return <div className="duplicate-field">
    <label className="field">{label}<input className="control" name={field} value={value}
      type={field === 'email' ? 'email' : 'text'} autoComplete={field} maxLength={field === 'email' ? 254 : 20} required
      onChange={(event) => onChange(event.target.value)} /></label>
    <button className="button" type="button" aria-label={label + ' 중복확인'} onClick={onCheck}>중복확인</button>
    {checked && <p className="success" role="status">사용할 수 있어요.</p>}
  </div>
}

export function SignupPage() {
  const [fields, setFields] = useState({ username: '', email: '' })
  const [checked, setChecked] = useState({ username: false, email: false })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function check(field: CheckedField) {
    const { check: validate, hint, taken } = validation[field]
    const value = fields[field]
    const valid = validate(value)
    const ok = valid && available(field, value)
    setChecked({ ...checked, [field]: ok })
    setError(ok ? '' : valid ? taken : hint)
  }

  function duplicateField(field: CheckedField) {
    return <DuplicateCheck field={field} value={fields[field]} checked={checked[field]} onCheck={() => check(field)} onChange={(value) => {
      setFields({ ...fields, [field]: value })
      setChecked({ ...checked, [field]: false })
      setError('')
    }} />
  }

  return <AccountLayout title="회원가입" description="나만의 서울 여행을 기록할 계정을 만들어 보세요.">
    <form className="account-form" onSubmit={async (event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      setError('')
      if (!checked.username || !checked.email) {
        setError('아이디와 이메일 중복확인을 먼저 해 주세요.')
        return
      }
      setBusy(true)
      try {
        await register({ ...identityFrom(data), ...fields, nickname: String(data.get('nickname')), password: confirmedPassword(data) })
        navigate('/login?joined=1')
      } catch (failure) {
        setError((failure as Error).message)
      } finally {
        setBusy(false)
      }
    }}>
      <div className="form-grid">
        <IdentityFields />
        <label className="field">닉네임<input className="control" name="nickname" autoComplete="nickname" maxLength={24} required /></label>
        <div className="full-row">{duplicateField('username')}<p className="note">영문, 숫자, 밑줄 4~20자</p></div>
        <PasswordFields />
        <div className="full-row">{duplicateField('email')}<p className="note">이메일은 본인 확인과 비밀번호 복구에 사용해요.</p></div>
      </div>
      <p className="notice">체험용 계정은 이 브라우저에 저장돼요. 테스트용 정보를 입력해 주세요.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary account-submit" type="submit" disabled={busy}>{busy ? '가입 처리 중…' : '회원가입'}</button>
    </form>
    <p className="account-alternate">이미 계정이 있으신가요? <Link className="text-link" href="/login">로그인</Link></p>
  </AccountLayout>
}
