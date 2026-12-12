import { Button } from '../ui'
import styles from '../../pages/Pages.module.css'

export function EmptyState({ filtered, total, onReset }: { filtered: boolean; total: number; onReset: () => void }) {
  return <div className={styles.empty} role="status">
    <h3>{total > 0 ? 'Нет записей на этой странице' : filtered ? 'Ничего не найдено' : 'Пока нет записей'}</h3>
    {total > 0 && <p>Вернитесь на предыдущую страницу.</p>}
    {total === 0 && filtered && <p>Измените условия поиска или сбросьте фильтры.</p>}
    {filtered && <Button variant="secondary" onClick={onReset}>Сбросить фильтры</Button>}
  </div>
}
