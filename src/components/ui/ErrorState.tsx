import { Button } from './Button'
export function ErrorState({ message, retry, title = 'Не удалось загрузить данные' }: { message: string; retry?: () => void; title?: string }) {
  return <div className="error-state" role="alert"><h2>{title}</h2><p>{message}</p>{retry && <Button variant="secondary" onClick={retry}>Повторить</Button>}</div>
}
