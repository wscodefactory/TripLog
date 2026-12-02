export function IdentityFields() {
  return <>
    <label className="field">이름<input className="control" name="name" autoComplete="name" required maxLength={40} /></label>
    <label className="field">생년월일<input className="control" name="birthday" type="date" autoComplete="bday" required /></label>
    <label className="field">전화번호<input className="control" name="phone" type="tel" autoComplete="tel-national" maxLength={13}
      placeholder="010-1234-5678" required /></label>
  </>
}

export function PasswordFields({ reset = false }: { reset?: boolean }) {
  const label = reset ? '새 비밀번호' : '비밀번호'
  return <>
    <label className="field">{label}<input className="control" type="password" name="password"
      autoComplete="new-password" minLength={8} maxLength={64} placeholder="8~64자" required /></label>
    <label className="field">{label} 확인<input className="control" type="password" name="confirm"
      autoComplete="new-password" minLength={8} maxLength={64} required /></label>
  </>
}

export function identityFrom(data: FormData) {
  return { name: String(data.get('name')), birthday: String(data.get('birthday')), phone: String(data.get('phone')) }
}

export function confirmedPassword(data: FormData) {
  const password = String(data.get('password'))
  if (password !== data.get('confirm')) throw new Error('비밀번호와 확인란이 일치하지 않아요.')
  return password
}
