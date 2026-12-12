import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { getApiErrorMessage } from '../../api/client'
import { Button, Input, Loader } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import styles from '../Pages.module.css'

export function Login() {
  const { user, login, loading } = useAuth()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const from = location.state?.from
  const next = typeof from === 'string' && /^\/(?![/\\])/.test(from)
    && !/^\/(login|register|connection)(?:[/?#]|$)/.test(from) ? from : '/'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await login({ login: username.trim(), password })
    } catch (cause) {
      setError(getApiErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loader label="Проверка сеанса…" />
  if (user) return <Navigate to={next} replace />
  return <>
    <div className={styles.heading}><h1>Вход в Task Tracker</h1></div>
    <section className={`${styles.panel} ${styles.formPanel}`}>
      <form className={styles.form} onSubmit={submit}>
        <fieldset className={styles.fieldset} disabled={busy}>
          <Input label="Логин" name="login" required autoComplete="username" autoCapitalize="none"
            value={username} onChange={(event) => setUsername(event.target.value)} />
          <Input label="Пароль" name="password" type="password" required maxLength={128} autoComplete="current-password"
            value={password} onChange={(event) => setPassword(event.target.value)} />
        </fieldset>
        {location.state?.registered && <p className={styles.success} role="status">Аккаунт создан. Войдите с вашим логином и паролем.</p>}
        {error && <p className={styles.formError} role="alert">{error}</p>}
        <div className={styles.formActions}>
          <Button type="submit" disabled={busy}>{busy ? 'Вход…' : 'Войти'}</Button>
          <Link to="/register" state={{ from: next }}>Создать аккаунт</Link>
        </div>
      </form>
    </section>
  </>
}
