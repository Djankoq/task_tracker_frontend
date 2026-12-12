import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../api/client'
import { Button, Input, Loader } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import styles from '../Pages.module.css'

export function Register() {
  const { user, register, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [draft, setDraft] = useState({ login: '', display_name: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await register({ ...draft, login: draft.login.trim().toLowerCase(), display_name: draft.display_name.trim() })
      navigate('/login', { replace: true, state: { registered: true, from: location.state?.from } })
    } catch (cause) {
      setError(getApiErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loader label="Проверка сеанса…" />
  if (user) return <Navigate to="/" replace />
  return <>
    <div className={styles.heading}><h1>Регистрация в Task Tracker</h1></div>
    <section className={`${styles.panel} ${styles.formPanel}`}>
      <form className={styles.form} onSubmit={submit}>
        <fieldset className={styles.fieldset} disabled={busy}>
          <Input label="Имя" name="display_name" required autoComplete="name"
            value={draft.display_name} onChange={(event) => setDraft({ ...draft, display_name: event.target.value })} />
          <Input label="Логин" name="login" required autoComplete="username" autoCapitalize="none"
            value={draft.login} onChange={(event) => setDraft({ ...draft, login: event.target.value })} />
          <Input label="Пароль" name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password"
            hint="От 8 до 128 символов." value={draft.password}
            onChange={(event) => setDraft({ ...draft, password: event.target.value })} />
        </fieldset>
        {error && <p className={styles.formError} role="alert">{error}</p>}
        <div className={styles.formActions}>
          <Button type="submit" disabled={busy}>{busy ? 'Регистрация…' : 'Зарегистрироваться'}</Button>
          <Link to="/login" state={{ from: location.state?.from }}>Войти</Link>
        </div>
      </form>
    </section>
  </>
}
