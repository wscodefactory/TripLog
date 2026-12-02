import { readLocal, writeLocal } from '../../lib/storage'

export type User = { id: string; username: string; nickname: string; role: 'member' | 'admin' }
export type Identity = { name: string; birthday: string; phone: string }
export type Registration = Identity & { username: string; nickname: string; email: string; password: string }
type Account = Omit<Registration, 'password'> & { id: string; salt: string; verifier: string }
type Reset = { token: string; accountId: string; expires: number; accountVerifier: string }

const accountKey = 'triplog.accounts.v1'
const resetKey = 'triplog.reset.v1'
const sessionKey = 'triplog.session.v1'
const accounts = () => readLocal<Account[]>(accountKey, [])
const demoUsers: Record<'member' | 'admin', User> = {
  member: { id: 'demo-member', username: 'traveler', nickname: '서울 산책자', role: 'member' },
  admin: { id: 'demo-admin', username: 'manager', nickname: 'TripLog 관리자', role: 'admin' },
}

const normalized = (value: string) => value.trim().toLowerCase()
const digits = (value: string) => value.replace(/\D/g, '')
const randomHex = (bytes: number) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, '0')).join('')

async function passwordVerifier(password: string, salt: string) {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const result = await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', iterations: 150_000, salt: encoder.encode(salt),
  }, key, 256)
  return Array.from(new Uint8Array(result), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function toUser(account: Account): User {
  return { id: account.id, username: account.username, nickname: account.nickname, role: 'member' }
}

export function saveSession(user: User | null) {
  if (!writeLocal(sessionKey, user?.id ?? null)) throw new Error('브라우저에 로그인 상태를 저장할 수 없어요.')
}

export function restoreSession() {
  const id = readLocal<string | null>(sessionKey, null)
  const demo = Object.values(demoUsers).find((user) => user.id === id)
  const account = accounts().find((item) => item.id === id)
  return demo ?? (account ? toUser(account) : null)
}

export const getDemoUser = (role: User['role']) => demoUsers[role]
export const validUsername = (value: string) => /^[a-z0-9_]{4,20}$/i.test(value.trim())
export const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
export const validPassword = (value: string) => value.length >= 8 && value.length <= 64

export function available(field: 'username' | 'email', value: string) {
  const taken = field === 'username' && Object.values(demoUsers).some((user) => user.username === normalized(value))
  return !taken && !accounts().some((account) => account[field] === normalized(value))
}

export async function register(form: Registration) {
  const { password, ...profile } = form
  if (!validUsername(profile.username) || !validEmail(profile.email) || !validPassword(password)) {
    throw new Error('아이디, 이메일, 비밀번호 형식을 확인해 주세요.')
  }
  if (!profile.name.trim() || !profile.nickname.trim() || !profile.birthday || !/^01\d{8,9}$/.test(digits(profile.phone))) {
    throw new Error('이름, 생년월일, 전화번호, 닉네임을 확인해 주세요.')
  }
  const salt = randomHex(16)
  const verifier = await passwordVerifier(password, salt)
  if (!available('username', profile.username) || !available('email', profile.email)) {
    throw new Error('이미 등록된 아이디나 이메일이에요.')
  }
  const account: Account = {
    ...profile, id: crypto.randomUUID(), name: profile.name.trim(), nickname: profile.nickname.trim(),
    username: normalized(profile.username), email: normalized(profile.email), phone: digits(profile.phone), salt, verifier,
  }
  if (!writeLocal(accountKey, [...accounts(), account])) throw new Error('브라우저에 계정을 저장할 수 없어요.')
}

export async function login(username: string, password: string) {
  const account = accounts().find((item) => item.username === normalized(username))
  if (!account || await passwordVerifier(password, account.salt) !== account.verifier) {
    throw new Error('아이디나 비밀번호를 다시 확인해 주세요.')
  }
  return toUser(account)
}

function identityMatches(account: Account, fields: Identity) {
  return account.name === fields.name.trim() && account.birthday === fields.birthday && account.phone === digits(fields.phone)
}

export function findUsernames(fields: Identity) {
  return accounts().filter((account) => identityMatches(account, fields)).map((account) => account.username)
}

export function requestReset(fields: Identity & { email: string }) {
  const account = accounts().find((item) => identityMatches(item, fields) && item.email === normalized(fields.email))
  if (!account) return null
  const token = randomHex(24)
  const active = readLocal<Reset[]>(resetKey, []).filter((reset) => reset.expires > Date.now() && reset.accountId !== account.id)
  const reset = { token, accountId: account.id, expires: Date.now() + 15 * 60 * 1000, accountVerifier: account.verifier }
  if (!writeLocal(resetKey, [...active, reset])) throw new Error('변경 링크를 만들 수 없어요.')
  return '/reset-password?token=' + token
}

function findReset(token: string) {
  const reset = readLocal<Reset[]>(resetKey, []).find((entry) => entry.token === token && entry.expires > Date.now())
  const account = accounts().find((entry) => entry.id === reset?.accountId && entry.verifier === reset?.accountVerifier)
  return account ? account : undefined
}

export const canReset = (token: string) => Boolean(findReset(token))

export async function resetPassword(token: string, password: string) {
  if (!validPassword(password)) throw new Error('새 비밀번호는 8~64자로 입력해 주세요.')
  if (!findReset(token)) throw new Error('링크가 만료됐거나 이미 사용되었어요.')
  const salt = randomHex(16)
  const verifier = await passwordVerifier(password, salt)
  const account = findReset(token)
  if (!account) throw new Error('링크가 만료됐거나 이미 사용되었어요.')
  if (!writeLocal(accountKey, accounts().map((entry) => entry.id === account.id ? { ...entry, salt, verifier } : entry))) {
    throw new Error('비밀번호를 저장할 수 없어요.')
  }
  writeLocal(resetKey, readLocal<Reset[]>(resetKey, []).filter((entry) => entry.token !== token))
}
