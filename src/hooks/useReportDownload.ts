import { useRef } from 'react'
import { useMutation } from './useMutation'

export function useReportDownload() {
  const { run, saving, error } = useMutation()
  const lastAction = useRef<(() => Promise<void>) | null>(null)

  function start(action: () => Promise<void>) {
    void run(() => {
      lastAction.current = action
      return action()
    }, 'Файл скачивается.', () => {}, () => {})
  }

  function retry() {
    if (lastAction.current) start(lastAction.current)
  }

  return { downloading: saving, error, start, retry }
}
