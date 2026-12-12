import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import axios from 'axios'
import { createServer } from 'vite'
const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null } })
after(() => server.close())
const client = await server.ssrLoadModule('/src/api/client.ts')
const { authApi } = await server.ssrLoadModule('/src/api/auth.ts')
const { usersApi } = await server.ssrLoadModule('/src/api/users.ts')
const { projectsApi } = await server.ssrLoadModule('/src/api/projects.ts')
const { tasksApi } = await server.ssrLoadModule('/src/api/tasks.ts')
const { createDashboardLoader, reportsApi } = await server.ssrLoadModule('/src/api/reports.ts')
const { readListParams, positiveId } = await server.ssrLoadModule('/src/utils/listParams.ts')
const { deadlineBound, nonNegativeInteger, withFilters } = await server.ssrLoadModule('/src/utils/filterParams.ts')
const { collectPages } = await server.ssrLoadModule('/src/api/options.ts')
const { required } = await server.ssrLoadModule('/src/utils/validation.ts')
const { toApiDeadline, toLocalDateTime } = await server.ssrLoadModule('/src/utils/dates.ts')
function respond(config, data = {}) {
  return Promise.resolve({ config, data, status: 200, statusText: 'OK', headers: {} })
}
test('CRUD services use correct URLs, verbs, pagination and request bodies', async () => {
  for (const [resource, service] of [['users', usersApi], ['projects', projectsApi], ['tasks', tasksApi]]) {
    const requests = []
    client.apiClient.defaults.adapter = (config) => { requests.push(config); return respond(config) }
    const signal = new AbortController().signal
    const params = { page: 2, per_page: 5, sort_by: 'title', sort_order: 'desc', search: 'API' }
    await service.getAll(params, signal)
    await service.getById(7, signal)
    await service.create({ name: 'Create' })
    await service.update(7, { name: 'Update' })
    await service.delete(7)
    assert.deepEqual(requests.map((request) => [request.method, request.url]), [
      ['get', resource === 'users' ? '/admin/users' : '/' + resource + '/'], ['get', '/' + resource + '/7'],
      ['post', '/' + resource + '/'], ['put', '/' + resource + '/7'], ['delete', '/' + resource + '/7'],
    ])
    assert.deepEqual(requests[0].params, params)
    assert.equal(requests[0].signal, signal)
    assert.deepEqual(JSON.parse(requests[2].data), { name: 'Create' })
    assert.deepEqual(JSON.parse(requests[3].data), { name: 'Update' })
    await assert.rejects(service.getById(-1), /ID/)
    await assert.rejects(service.delete(Number.MAX_SAFE_INTEGER + 1), /ID/)
  }
})
test('auth requests keep public credentials separate from protected JWT requests', async () => {
  const calls = []
  client.setSessionToken('existing-session')
  client.apiClient.defaults.adapter = (config) => {
    calls.push([config.url, config.headers.get('Authorization'), config.data])
    return respond(config, { access_token: 'test-jwt' })
  }
  try {
    const payload = { login: 'member', password: 'password-test' }
    const issued = await authApi.login(payload)
    await authApi.register({ ...payload, display_name: 'Member' })
    await authApi.me(undefined, issued.access_token)
    await authApi.logout(issued.access_token)
    assert.deepEqual(calls.map(([url, auth]) => [url, auth]), [
      ['/auth/login', false], ['/auth/register', false],
      ['/auth/me', 'Bearer test-jwt'], ['/auth/logout', 'Bearer test-jwt'],
    ])
    assert.deepEqual(JSON.parse(calls[0][2]), payload)
  } finally {
    client.setSessionToken(null)
  }
})
test('a protected 401 clears the JWT and emits the expiration event', async () => {
  const previousWindow = globalThis.window
  const browser = new EventTarget()
  globalThis.window = browser
  let expirations = 0
  browser.addEventListener('task-tracker:unauthorized', () => { expirations++ })
  client.setSessionToken('expired-test-token')
  client.apiClient.defaults.adapter = (config) => Promise.reject(new axios.AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, {
    status: 401, data: { code: 'unauthorized', message: 'Invalid or expired session' },
  }))
  try {
    await assert.rejects(authApi.me(), /Войдите снова/)
    assert.equal(client.getSessionToken(), null)
    assert.equal(expirations, 1)
  } finally {
    globalThis.window = previousWindow
    client.setSessionToken(null)
  }
})
test('project member lookup follows the paginated response', async () => {
  const seen = []
  const controller = new AbortController()
  client.apiClient.defaults.adapter = (config) => {
    assert.equal(config.url, '/projects/1/members')
    assert.equal(config.signal, controller.signal)
    assert.equal(config.params.per_page, 100)
    seen.push(config.params.page)
    return respond(config, { items: [{ user_id: config.params.page }], total_pages: 2 })
  }
  assert.deepEqual(await projectsApi.members(1, controller.signal), [{ user_id: 1 }, { user_id: 2 }])
  assert.deepEqual(seen, [1, 2])
})
test('request interceptor adds current Bearer token without overwriting an explicit token', async () => {
  client.setSessionToken('unit-test-token')
  let authorization
  client.apiClient.defaults.adapter = (config) => { authorization = config.headers.get('Authorization'); return respond(config) }
  await usersApi.me()
  assert.equal(authorization, 'Bearer unit-test-token')
  await client.apiClient.get('/users/me', { headers: { Authorization: 'Bearer replacement' } })
  assert.equal(authorization, 'Bearer replacement')
  client.setSessionToken(null)
  await usersApi.me()
  assert.equal(authorization, undefined)
})
test('response interceptor normalizes API errors and preserves body field locations', async () => {
  client.apiClient.defaults.adapter = (config) => Promise.reject(new axios.AxiosError('Bad Request', 'ERR_BAD_REQUEST', config, null, {
    status: 400, data: { code: 'validation_error', message: 'Invalid request data', details: [{ loc: ['body', 'login'], msg: 'Invalid login', type: 'value_error' }] },
  }))
  await assert.rejects(usersApi.create({}), (error) => {
    assert.ok(error instanceof client.ApiError)
    assert.equal(error.status, 400)
    assert.equal(error.code, 'validation_error')
    assert.equal(error.message, 'Проверьте введённые данные.')
    assert.ok(client.getFieldErrors(error).login)
    return true
  })
})
test('response interceptor preserves cancellation and translates connection failures', async () => {
  client.apiClient.defaults.adapter = () => Promise.reject(new axios.CanceledError())
  await assert.rejects(usersApi.me(), client.isCanceled)
  client.apiClient.defaults.adapter = (config) => Promise.reject(new axios.AxiosError('Network', 'ERR_NETWORK', config))
  await assert.rejects(usersApi.me(), /Нет связи с API/)
})
test('dashboard reuses a recent period only for the same session', async () => {
  const load = createDashboardLoader()
  const controller = new AbortController()
  const requests = []
  const date_to = new Date().toISOString().slice(0, 10)
  client.apiClient.defaults.adapter = (config) => {
    requests.push(config.params.period)
    return respond(config, config.url.endsWith('/kpi') ? { date_to, in_progress_tasks: 2 } : [])
  }
  try {
    client.setSessionToken('report-session-a')
    const week = await load('week', controller.signal)
    await load('year', controller.signal)
    assert.equal(await load('week', controller.signal), week)
    assert.equal(week.summary.in_progress_tasks, 2)
    assert.deepEqual(requests, ['week', 'week', 'year', 'year'])

    client.setSessionToken('report-session-b')
    assert.notEqual(await load('week', controller.signal), week)
    assert.deepEqual(requests.slice(4), ['week', 'week'])
  } finally {
    client.setSessionToken(null)
  }
})
test('PDF download reads JSON errors returned in Blob mode', async () => {
  client.apiClient.defaults.adapter = (config) => {
    assert.equal(config.responseType, 'blob')
    assert.equal(config.url, '/reports/documents/task/42/pdf')
    return Promise.reject(new axios.AxiosError('Not Found', 'ERR_BAD_REQUEST', config, null, {
      status: 404,
      data: new Blob([JSON.stringify({ code: 'not_found', message: 'Task not found' })], { type: 'application/json' }),
    }))
  }
  await assert.rejects(reportsApi.downloadTask(42), (error) => {
    assert.equal(error.code, 'not_found')
    assert.equal(error.message, 'Задача не найдена или недоступна.')
    return true
  })
})
test('invalid persisted URL parameters are normalized and search whitespace omitted', () => {
  assert.equal(positiveId('1.5'), undefined)
  assert.equal(positiveId('9007199254740992'), undefined)
  assert.equal(positiveId('-1'), undefined)
  assert.deepEqual(readListParams(new URLSearchParams('page=-1&per_page=101&sort_by=password_hash&search=+++'), ['user_id'], 'user_id'),
    { page: 1, per_page: 10, search: undefined, sort_by: 'user_id', sort_order: 'asc' })
})
test('lookup options load all pages and form validation rejects blanks and null bytes', async () => {
  const signal = new AbortController().signal
  const result = await collectPages(async (page) => ({ items: [page], total_pages: 3 }), signal)
  assert.deepEqual(result, [1, 2, 3])
  assert.ok(required('   ', 'Имя'))
  assert.ok(required('a\0b', 'Имя'))
  assert.equal(required('Анна', 'Имя'), undefined)
})
test('editing task text preserves the exact original deadline including fractional seconds', () => {
  const original = '2026-12-10T12:00:37.123456+03:00'
  const displayed = toLocalDateTime(original)
  assert.equal(toApiDeadline(displayed, original), original)
  assert.equal(toApiDeadline('2026-12-11T15:30', original), new Date('2026-12-11T15:30').toISOString())
})

test('changing and resetting filters preserves sorting and page size, and resets the page', () => {
  const original = new URLSearchParams('page=2&per_page=5&sort_by=title&sort_order=desc&status=todo')
  assert.equal(withFilters(original, { status: 'todo' }).get('page'), '2')
  const filtered = withFilters(original, { search: 'стенд', task_id_min: '3', task_id_max: '6' })
  assert.equal(original.get('page'), '2')
  assert.equal(filtered.get('page'), '1')
  assert.equal(filtered.get('status'), 'todo')
  const reset = withFilters(filtered, { search: '', status: '', task_id_min: '', task_id_max: '' })
  assert.deepEqual(Object.fromEntries(reset), { page: '1', per_page: '5', sort_by: 'title', sort_order: 'desc' })
})

test('date bounds include the full UTC day and keep precise timestamps in existing links', () => {
  assert.equal(deadlineBound('2028-02-29', 'from'), '2028-02-29T00:00:00Z')
  assert.equal(deadlineBound('2028-02-29', 'to'), '2028-02-29T23:59:59.999999Z')
  assert.equal(deadlineBound('2027-02-29', 'to'), undefined)
  assert.equal(deadlineBound('2026-11-28T14:15:00.123456+03:00', 'to'), '2026-11-28T14:15:00.123456+03:00')
  assert.equal(nonNegativeInteger('0'), 0)
  assert.equal(nonNegativeInteger('-1'), undefined)
})
