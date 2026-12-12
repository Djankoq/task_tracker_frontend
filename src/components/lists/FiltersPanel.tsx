import { useEffect, useEffectEvent, useId, useState, type FormEvent } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { Button, Input } from '../ui'
import { positiveId } from '../../utils/listParams'
import { calendarDate, nonNegativeInteger } from '../../utils/filterParams'
import styles from './FiltersPanel.module.css'

export type ListFilter =
  | { name: string; label: string; options: { value: string; label: string }[] }
  | { name: string; label: string; type: 'number' }

export interface RangeFilter {
  label: string
  lower: string
  upper: string
  type: 'number' | 'date'
  min?: 0 | 1
}

interface Props {
  params: URLSearchParams
  filters: readonly ListFilter[]
  ranges: readonly RangeFilter[]
  resetVersion: number
  onChange: (changes: Record<string, string>) => void
  onReset: () => void
}

function SearchFilter({ value, resetVersion, onChange }: {
  value: string
  resetVersion: number
  onChange: (value: string) => void
}) {
  const { key } = useLocation()
  const navigation = useNavigationType()
  const [draft, setDraft] = useState({ text: value, value, key, resetVersion })

  if (draft.key !== key || draft.value !== value || draft.resetVersion !== resetVersion) {
    const restore = draft.value !== value || draft.resetVersion !== resetVersion || navigation === 'POP'
    setDraft({ text: restore ? value : draft.text, value, key, resetVersion })
  }

  const applySearch = useEffectEvent(onChange)
  const search = draft.text.trim()
  useEffect(() => {
    if (search === value) return
    const timer = window.setTimeout(() => applySearch(search), 500)
    return () => window.clearTimeout(timer)
  }, [search, value])

  return <Input name="search" label="Поиск" type="search" placeholder="Введите запрос"
    value={draft.text} onChange={(event) => setDraft({ ...draft, text: event.target.value })} />
}

function RangeFields({ range, lower, upper, onChange }: {
  range: RangeFilter
  lower: string
  upper: string
  onChange: Props['onChange']
}) {
  const [error, setError] = useState('')
  const errorId = useId()
  const dateRange = range.type === 'date'
  const lowerLabel = dateRange ? 'От' : 'Мин.'
  const upperLabel = dateRange ? 'До' : 'Макс.'
  const read = dateRange ? calendarDate : range.min === 0 ? nonNegativeInteger : positiveId

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const start = String(fields.get(range.lower) || '').trim()
    const end = String(fields.get(range.upper) || '').trim()
    const parsedStart = read(start)
    const parsedEnd = read(end)
    const invalid = event.currentTarget.querySelector('input:invalid')
    if (invalid || (start && parsedStart === undefined) || (end && parsedEnd === undefined)) {
      setError(dateRange ? 'Укажите корректную дату.' : 'Укажите допустимое целое число от ' + (range.min ?? 1) + '.')
      return
    }
    if (parsedStart !== undefined && parsedEnd !== undefined && parsedStart > parsedEnd) {
      setError(dateRange ? 'Дата «От» должна быть раньше даты «До» или совпадать с ней.' : 'Минимум должен быть меньше максимума или равен ему.')
      return
    }
    setError('')
    onChange({ [range.lower]: start, [range.upper]: end })
  }

  return <form onSubmit={submit} className={styles.range} noValidate>
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend>{range.label}</legend>
      <div className={styles.rangeInputs}>
        <Input name={range.lower} label={lowerLabel} type={range.type}
          defaultValue={dateRange ? lower.slice(0, 10) : lower}
          min={dateRange ? undefined : range.min ?? 1} step={dateRange ? undefined : 1} />
        <Input name={range.upper} label={upperLabel} type={range.type}
          defaultValue={dateRange ? upper.slice(0, 10) : upper}
          min={dateRange ? undefined : range.min ?? 1} step={dateRange ? undefined : 1} />
      </div>
      {error && <p className={styles.error} id={errorId} role="alert">{error}</p>}
    </fieldset>
    <Button type="submit" variant="secondary" aria-label={'Применить: ' + range.label}>Применить</Button>
  </form>
}

function NumberFilter({ filter, value, onChange }: {
  filter: Extract<ListFilter, { type: 'number' }>
  value: string
  onChange: Props['onChange']
}) {
  const [error, setError] = useState('')
  return <form className={styles.exact} onSubmit={(event) => {
    event.preventDefault()
    const input = String(new FormData(event.currentTarget).get(filter.name) || '')
    if (event.currentTarget.querySelector('input:invalid') || (input && positiveId(input) === undefined)) {
      setError('Укажите целый ID больше нуля.')
      return
    }
    setError('')
    onChange({ [filter.name]: input })
  }} noValidate>
    <Input name={filter.name} label={filter.label} type="number" min={1} step={1} defaultValue={value} error={error || undefined} />
    <Button type="submit" variant="secondary" aria-label={'Применить: ' + filter.label}>Применить</Button>
  </form>
}

export function FiltersPanel({ params, filters, ranges, resetVersion, onChange, onReset }: Props) {
  const search = params.get('search') || ''
  const chips = [{ name: 'search', label: 'Поиск', value: search }]
  for (const filter of filters) {
    const value = params.get(filter.name)
    if (value) {
      const label = 'options' in filter ? filter.options.find((option) => option.value === value)?.label : value
      chips.push({ name: filter.name, label: filter.label, value: label || value })
    }
  }
  for (const range of ranges) {
    const lower = params.get(range.lower)
    const upper = params.get(range.upper)
    if (lower) chips.push({ name: range.lower, label: range.label + ' от', value: lower })
    if (upper) chips.push({ name: range.upper, label: range.label + ' до', value: upper })
  }
  return <section className={styles.panel} aria-label="Фильтры">
    <div className={styles.heading}>
      <h3>Фильтры</h3>
      <Button variant="secondary" onClick={onReset}>Сбросить все фильтры</Button>
    </div>
    <div className={styles.fields}>
      <SearchFilter value={search} resetVersion={resetVersion} onChange={(value) => onChange({ search: value })} />
      {filters.map((filter) => {
        const value = params.get(filter.name) || ''
        if ('options' in filter) return <label key={filter.name} className={styles.select}>
          {filter.label}
          <select className="select-input" name={filter.name} value={value} onChange={(event) => onChange({ [filter.name]: event.target.value })}>
            <option value="">Все</option>
            {filter.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        return <NumberFilter key={JSON.stringify([filter.name, value, resetVersion])} filter={filter} value={value} onChange={onChange} />
      })}
    </div>
    {ranges.length > 0 && <div className={styles.ranges}>
      {ranges.map((range) => {
        const lower = params.get(range.lower) || ''
        const upper = params.get(range.upper) || ''
        return <RangeFields key={JSON.stringify([range.lower, lower, upper, resetVersion])}
          range={range} lower={lower} upper={upper} onChange={onChange} />
      })}
    </div>}
    {chips.some((chip) => chip.value) && <ul className={styles.chips} aria-label="Активные фильтры">
      {chips.filter((chip) => chip.value).map((chip) => <li key={chip.name}>
        <button type="button" className={styles.chip}
          aria-label={'Убрать фильтр: ' + chip.label + ', ' + chip.value}
          onClick={() => onChange({ [chip.name]: '' })}>
          <span>{chip.label}: {chip.value}</span><span aria-hidden="true">×</span>
        </button>
      </li>)}
    </ul>}
  </section>
}
