const credit =
  '<a class="ev-credit" target="_blank" rel="noopener noreferrer" href="https://db-ip.com/">IP Geolocation by DB-IP</a>'
const labels = {
  start: 'Запуск бота',
  channelCheck: 'Проверка подписки на канал',
  alertsOn: 'Включены уведомления',
  alertsOff: 'Отключены уведомления',
  news: 'Подписка на новости',
  status: 'Запрос статуса',
  website: 'Запрос входа на сайт',
  myId: 'Запрос своего ID',
  open: 'Открытие приложения',
  signin: 'Вход',
  signup: 'Создание аккаунта',
  link: 'Связаны аккаунты',
  nav_feed: 'Главная',
  nav_chats: 'Список чатов',
  nav_me: 'Профиль',
  nav_mine: 'Мои объявления',
  nav_membership: 'Подписка',
  nav_services: 'Услуги',
  nav_post: 'Создание объявления',
  nav_saved: 'Избранное',
  nav_subscribe: 'Подписка',
  maleEntry: 'Начата регистрация мужчины',
  femaleEntry: 'Согласие на верификацию',
  photo: 'Фото принято',
  challenge: 'Начата видеопроверка',
  profile: 'Анкета отправлена на проверку',
  changeEntry: 'Изменение регистрации',
  paymentOpened: 'Открыта страница оплаты',
  requestManager: 'Заявка менеджеру',
  redeemTrial: 'Активирован пробный доступ',
  register: 'Анкета заполнена',
  post: 'Объявление отправлено на проверку',
  editAd: 'Объявление изменено',
  view: 'Просмотр объявления',
  viewProfile: 'Просмотр анкеты',
  reply: 'Отклик на объявление',
  send: 'Отправлено сообщение',
  react: 'Изменение реакции',
  reportChat: 'Жалоба на чат',
  report: 'Жалоба на объявление',
  blockChat: 'Блокировка в чате',
  block: 'Блокировка',
  unblock: 'Разблокировка',
  bookmark: 'Изменение избранного',
  rate: 'Оценка общения',
  saveAvatar: 'Изменение аватара',
  notificationPreference: 'Настройка уведомлений',
  archive: 'Объявление в архиве',
  hide: 'Изменение видимости объявления',
  bump: 'Поднятие объявления',
  uploadPhoto: 'Добавлено фото',
  removePhoto: 'Удалено фото',
  invoice: 'Создан счёт',
  saveMatchmaker: 'Сохранение услуги',
}
const origins = {
  ref: 'Реферальная ссылка',
  website: 'Вход на сайт',
  verify: 'Верификация',
  create: 'Создание объявления',
  link: 'Ссылка',
}
const sources = { bot: 'Бот', mini: 'Mini App', web: 'Сайт' }
const stamp = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})
export function createTimeline({
  b,
  e,
  form,
  sel,
  inp,
  request,
  render,
  toast,
  view,
  demo,
}) {
  let filters = {},
    data,
    loading = false,
    version = 0,
    failed = false,
    owner
  function mock(x) {
    const users = view().admin.users
    const list = [
      ['501', 'open', 'mini'],
      ['502', 'profile', 'bot'],
      ['501', 'start', 'bot', true],
      ['web-sample', 'signin', 'web'],
      ['502', 'open', 'mini'],
      ['502', 'start', 'bot'],
      ['501', 'start', 'bot'],
    ]
      .map(([uid, action, source, repeat], i) => {
        const p = users.find((p) => p.uid === uid)
        return {
          uid,
          id: p?.id,
          name: p?.name,
          username: p?.username,
          action,
          source,
          repeat,
          at: Date.now() - i * 60000,
          address: source === 'bot' ? '' : '192.0.2.1 (Россия, Москва)',
        }
      })
      .filter(
        (p) =>
          (!x.uid || x.uid === p.uid) &&
          (!x.source || x.source === p.source) &&
          (x.mode === 'all' ||
            (x.mode === 'starts' ? p.action === 'start' : p.address)) &&
          [p.name, p.username, p.uid, p.address].some((t) =>
            t
              ?.toLowerCase()
              .includes((x.q || '').replace(/^@/, '').toLowerCase()),
          ),
      )
    return {
      items: list,
      total: list.length,
      people: new Set(list.map((p) => p.uid)).size,
    }
  }
  const query = (x) =>
    demo ? Promise.resolve(mock(x)) : request({ ...x, op: 'activityPage' })
  async function load(patch = {}, more = false) {
    if (!view()?.rights.manage) return
    const ticket = ++version
    owner = view().me.id
    filters = { mode: 'starts', ...filters, ...patch }
    const before = more ? data?.next : ''
    if (!more) data = null
    failed = false
    loading = true
    render()
    try {
      const answer = await query({ ...filters, before })
      if (
        ticket !== version ||
        view()?.me.id !== owner ||
        !view()?.rights.manage
      )
        return
      data = more
        ? { ...answer, items: [...data.items, ...answer.items] }
        : answer
    } catch (err) {
      if (ticket === version) {
        failed = true
        if (!err.shown) toast(err.message)
      }
    } finally {
      if (ticket === version) {
        loading = false
        render()
      }
    }
  }
  async function recent(el, uid) {
    if (!el || !view()?.rights.manage) return
    try {
      const result = await query({ mode: 'logins', uid })
      if (!el.isConnected || !view()?.rights.manage) return
      const login = result.items[0]?.address ? result.items[0] : null
      el.textContent = login
        ? 'IP последнего входа · ' +
          stamp.format(login.at) +
          ' МСК\n' +
          login.address
        : 'IP входа пока не зафиксирован'
      if (login) el.insertAdjacentHTML('beforeend', credit)
    } catch {
      el.textContent = 'Не удалось загрузить IP'
    }
  }
  function html() {
    const { mode = 'starts', q = '', days = 0, uid = '', source = '' } = filters
    const rows = owner === view().me.id ? data : null
    const user = view().admin.users.find((p) => p.uid === uid)
    const head =
      '<div class="bar"><h2>Активность</h2>' +
      b('Обновить', 'evRefresh') +
      '</div>' +
      '<div class="ev-tabs">' +
      Object.entries({
        starts: 'Запуски бота',
        logins: 'Входы и IP',
        all: 'Все действия',
      })
        .map(([m, title]) =>
          b(title, 'evMode', m, mode === m ? 'selected' : '', mode === m),
        )
        .join('') +
      '</div>' +
      (uid
        ? '<div class="wrap">' +
          b('× ' + e(user?.name || uid), 'evClear') +
          (user ? b('Карточка', 'user', user.id) : '') +
          '</div>'
        : '') +
      form(
        'evFilter',
        inp(
          'q',
          'Поиск',
          q,
          'search',
          'maxlength="90" placeholder="Имя, @username, ID или IP"',
        ) +
          '<div class="ev-pair">' +
          sel(
            'days',
            'Период',
            { 0: 'Всё время', 1: '24 часа', 7: '7 дней', 30: '30 дней' },
            String(days),
          ) +
          (mode !== 'starts'
            ? sel(
                'source',
                'Источник',
                {
                  '': 'Все',
                  ...(mode === 'all' ? { bot: 'Бот' } : {}),
                  mini: 'Mini App',
                  web: 'Сайт',
                },
                source,
              )
            : '') +
          '</div>',
        'Показать',
      ) +
      (q || days || source ? b('Сбросить фильтры', 'evReset') : '')
    const body = rows
      ? '<div class="ev-totals"><span>Событий <b>' +
        rows.total +
        '</b></span><span>Пользователей <b>' +
        rows.people +
        '</b></span></div>' +
        '<small>Время по Москве. ' +
        (mode === 'starts'
          ? 'Каждая команда /start учитывается отдельно.'
          : 'Город по IP приблизительный. Telegram не передаёт IP боту.') +
        '</small>' +
        (rows.items.length
          ? rows.items
              .map(
                (p) =>
                  '<article class="ev-row"><div class="ev-identity">' +
                  b(e(p.name || p.username || p.uid), 'evPerson', p.uid) +
                  '<small>' +
                  e(p.username ? '@' + p.username + ' · ' : '') +
                  e(p.uid) +
                  '</small></div>' +
                  '<div class="ev-desc"><strong>' +
                  e(
                    p.action === 'start'
                      ? p.repeat
                        ? 'Повторный запуск'
                        : 'Первый запуск'
                      : labels[p.action] || p.action,
                  ) +
                  '</strong>' +
                  (p.detail
                    ? '<span>' + e(origins[p.detail]) + '</span>'
                    : '') +
                  (p.address ? '<span>' + e(p.address) + '</span>' : '') +
                  '<small>' +
                  sources[p.source] +
                  ' · ' +
                  stamp.format(p.at) +
                  '</small></div></article>',
              )
              .join('')
          : '<p>Событий не найдено</p>') +
        (rows.next && !loading ? b('Показать ещё', 'evMore') : '')
      : ''
    return (
      '<section class="stack panel ev-panel">' +
      head +
      body +
      (rows?.items.some((p) => p.address) ? credit : '') +
      (loading ? '<small>Загрузка…</small>' : '') +
      (failed
        ? '<p>Не удалось загрузить журнал. Нажмите «Обновить».</p>'
        : '') +
      '</section>'
    )
  }
  function action(k, id) {
    if (k === 'evPerson')
      return load({ uid: id, mode: 'all', days: 0, q: '', source: '' })
    if (k === 'evClear') return load({ uid: '' })
    if (k === 'evMode') return load({ mode: id, source: '' })
    if (k === 'evReset') return load({ days: 0, source: '', q: '' })
    return load({}, k === 'evMore')
  }
  return { html, recent, load, action }
}
