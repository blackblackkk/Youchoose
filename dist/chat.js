import { reactions } from './core.js'
export function createChats({
  D,
  tr,
  e,
  ic,
  b,
  avatar,
  view,
  request,
  close,
  toast,
  render,
  sync,
  demo,
  updateMarkup,
  unread,
}) {
  let room,
    listQuery = '',
    onlyNew = false
  const drafts = new Map()
  const $ = (s) => D.querySelector(s)
  const clock = (t) =>
    new Date(t).toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
    })
  const dayLabel = (t) => {
    const d = new Date(t),
      now = new Date()
    if (d.toDateString() === now.toDateString()) return tr('Сегодня', 'Today')
    now.setDate(now.getDate() - 1)
    if (d.toDateString() === now.toDateString()) return tr('Вчера', 'Yesterday')
    return d.toLocaleDateString(tr('ru', 'en-GB'), {
      day: 'numeric',
      month: 'long',
      year:
        d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
    })
  }
  const action = (icon, label, op, id = '', cls = '') =>
    b(ic(icon) + `<span class="sr">${label}</span>`, op, id, 'dm-icon ' + cls)
  const ticks = (seen) =>
    `<span class="dm-ticks" aria-label="${seen ? tr('Прочитано', 'Read') : tr('Отправлено', 'Sent')}">${ic(seen ? 'read' : 'check')}</span>`
  const shorten = (text) => text.replace(/\s+/g, ' ').slice(0, 100)
  const draftKey = (t) => view().me.id + '/' + t.id
  function list() {
    const items = view().threads,
      count = items.filter((t) => unread(t)).length
    return (
      `<section class="narrow dm-inbox"><div class="dm-heading"><h1>${tr('Сообщения', 'Messages')}</h1>${items.length ? b(tr('Непрочитанные', 'Unread') + ' · ' + count, 'dmUnread', '', onlyNew ? 'dm-filter active' : 'dm-filter') : ''}</div>` +
      (items.length
        ? `<label class="dm-find">${ic('search')}<input type="search" aria-label="${tr('Поиск по чатам', 'Search chats')}" placeholder="${tr('Имя или сообщение', 'Name or message')}" value="${e(listQuery)}"></label><div class="dm-list">${rows()}</div>`
        : `<div class="empty">${ic('talk')}<p>${tr('Откликнитесь на объявление, чтобы начать диалог.', 'Reply to a listing to start a chat.')}</p>${b(tr('К объявлениям', 'Browse listings'), 'go', 'feed', 'dark')}</div>`) +
      `</section>`
    )
  }
  function rows() {
    const q = listQuery.trim().toLowerCase()
    return (
      view()
        .threads.map((t) => {
          const n = unread(t),
            last = t.messages.at(-1),
            mine = last.from === view().me.id
          if (onlyNew && !n) return ''
          const found =
            q && !`${t.peer.name} ${t.title}`.toLowerCase().includes(q)
              ? t.messages.findLast((m) => m.text.toLowerCase().includes(q))
              : last
          if (!found) return ''
          const draft = !q && drafts.get(draftKey(t))?.text?.trim()
          const desc = draft
            ? `<em>${tr('Черновик', 'Draft')} · </em>${e(shorten(draft))}`
            : (found.from === view().me.id ? tr('Вы: ', 'You: ') : '') +
              e(shorten(found.text))
          const when =
            dayLabel(last.at) === tr('Сегодня', 'Today')
              ? clock(last.at)
              : dayLabel(last.at)
          return b(
            `<span class="portrait ${t.peer.online ? 'online' : ''}">${avatar(t.peer)}</span>
        <span class="dm-summary"><strong>${e(t.peer.name)}</strong><small>${e(t.title)}</small><span>${desc}</span></span>
        <span class="dm-meta"><time>${mine ? ticks(last.seen) : ''}${when}</time>${n ? `<i>${n}</i>` : ''}</span>`,
            'chat',
            t.id,
            'dm-row',
          )
        })
        .join('') ||
      `<p class="dm-empty">${q ? tr('Ничего не найдено', 'No results') : tr('Все сообщения прочитаны', 'All caught up')}</p>`
    )
  }
  function messageName(m) {
    if (room.review) return m.reporter ? room.data.reporter : room.data.reported
    return m.from === view().me.id ? tr('Вы', 'You') : room.data.peer.name
  }
  function bubbles(t) {
    let day = ''
    return t.messages
      .map((m, i) => {
        const date = dayLabel(m.at)
        const divider = date !== day ? `<div class="dm-day">${date}</div>` : ''
        day = date
        const mine = room.review ? !m.reporter : m.from === view().me.id
        const quote = t.messages[m.replyTo]
        const counts = new Map()
        for (const emo of Object.values(m.reactions || {}))
          counts.set(emo, (counts.get(emo) || 0) + 1)
        const reacts = Array.from(
          counts,
          ([emoji, n]) => `<span>${e(emoji)}${n > 1 ? ' ' + n : ''}</span>`,
        ).join('')
        return (
          divider +
          (room.firstUnread === i
            ? `<div class="dm-divider">${tr('Новые сообщения', 'New messages')}</div>`
            : '') +
          (room.review && t.message === i
            ? `<div class="dm-flag">${tr('Сообщение из жалобы', 'Reported message')}</div>`
            : '') +
          `<div class="dm-line ${mine ? 'self' : ''}" data-index="${i}"><div class="dm-bubble" ${room.review ? '' : 'role="button" tabindex="0" data-act="dmActions" data-id="' + i + '"'}>` +
          (room.review ? `<strong>${e(messageName(m))}</strong>` : '') +
          (quote
            ? b(
                `<strong>${e(messageName(quote))}</strong><span>${e(shorten(quote.text))}</span>`,
                'dmJump',
                m.replyTo,
                'dm-quote',
              )
            : '') +
          `<span class="dm-text" dir="auto">${e(m.text)}</span><span class="dm-trail">${reacts}<time>${clock(m.at)}${mine && !room.review ? ticks(m.seen) : ''}</time></span></div></div>`
        )
      })
      .join('')
  }
  function hideTools() {
    if (!room) return
    $('.dm-tools').hidden = true
    $('.dm-tools').innerHTML = ''
    $('.dm-menu')?.setAttribute('aria-expanded', 'false')
  }
  function showTools(html) {
    $('.dm-tools').innerHTML = html
    $('.dm-tools').hidden = false
  }
  function jump(index) {
    const row = $(`.dm-line[data-index="${index}"]`)
    if (!row) return
    row.scrollIntoView({ block: 'center' })
    row.classList.remove('flash')
    void row.offsetWidth
    row.classList.add('flash')
  }
  function search(step = 0) {
    const query = $('.dm-search input').value.trim().toLowerCase()
    const matches = room.data.messages.flatMap((m, i) =>
      query && m.text.toLowerCase().includes(query) ? [i] : [],
    )
    room.match = matches.length
      ? step
        ? (room.match + step + matches.length) % matches.length
        : matches.length - 1
      : -1
    $('.dm-search small').textContent = query
      ? `${room.match + 1}/${matches.length}`
      : ''
    if (room.match >= 0) jump(matches[room.match])
  }
  function resize() {
    const input = $('.dm-write')
    if (!input) return
    input.style.height = 'auto'
    input.style.height = Math.min(116, input.scrollHeight) + 'px'
    $('.dm-send').disabled = !input.value.trim()
  }
  function replyPreview() {
    const m = room.data.messages[room.replyTo],
      box = $('.dm-reply')
    box.hidden = !m
    box.innerHTML = m
      ? b(
          `<strong>${e(messageName(m))}</strong><span>${e(shorten(m.text))}</span>`,
          'dmJump',
          room.replyTo,
          'dm-quote',
        ) + action('x', tr('Отменить ответ', 'Cancel reply'), 'dmCancel')
      : ''
  }
  function composer() {
    const t = room.data,
      box = $('.dm-compose')
    if (room.review) {
      if (!box.children.length)
        box.innerHTML = `<div class="dm-viewonly">${ic('shield')}${tr('Только просмотр · жалоба открыта', 'Read only · open report')}</div>`
      return
    }
    const can = t.to === view().me.id || t.messages.some((m) => m.from === t.to)
    if (!can) {
      box.innerHTML = `<div class="dm-wait">${tr('Отклик отправлен. Дождитесь ответа автора.', 'Reply sent. Wait for the author to respond.')}${demo ? b(tr('Имитировать ответ', 'Simulate reply'), 'mockAnswer', t.id) : ''}</div>`
    } else if (!$('.dm-write')) {
      const draft = drafts.get(draftKey(t))
      room.replyTo = draft?.replyTo
      box.innerHTML = `<div class="dm-reply" hidden></div>
        <form data-op="send" data-id="${e(t.id)}"><textarea class="dm-write" rows="1" maxlength="2000" required name="text" aria-label="${tr('Сообщение', 'Message')}" placeholder="${tr('Сообщение', 'Message')}"></textarea>
        <button class="dm-send" aria-label="${tr('Отправить', 'Send')}" disabled>${ic('send')}</button></form>`
      $('.dm-write').value = draft?.text || ''
      replyPreview()
      resize()
    }
  }
  function atEnd() {
    const log = $('.dm-log')
    return log.scrollHeight - log.scrollTop - log.clientHeight < 45
  }
  function scrollState() {
    if (!room) return
    const down = $('.dm-down')
    down.hidden = atEnd()
    const n = room.review ? 0 : unread(room.data)
    down.querySelector('i').textContent = n || ''
  }
  function paint(initial = false, bottom = false) {
    const t = room.data,
      log = $('.dm-log'),
      follow = atEnd(),
      top = log.scrollTop
    const changed = updateMarkup(log, bubbles(t))
    composer()
    if (initial && room.review && t.message != null) jump(t.message)
    else if (initial && room.firstUnread >= 0)
      $('.dm-divider')?.scrollIntoView({ block: 'start' })
    else if (bottom || initial || follow) log.scrollTop = log.scrollHeight
    else if (changed) log.scrollTop = top
    scrollState()
    if (!room.review) status()
  }
  function status() {
    const { typing, data } = room,
      label = $('.dm-status')
    label.textContent = typing
      ? tr('печатает…', 'typing…')
      : data.peer.online
        ? tr('в сети', 'online')
        : tr('не в сети', 'offline')
    label.classList.toggle('on', typing || data.peer.online)
  }
  function fit() {
    if (!room) return
    const vv = window.visualViewport
    if (!vv) return
    const follow = atEnd()
    D.style.setProperty('--visible', vv.height + 'px')
    D.style.setProperty('--offset', vv.offsetTop + 'px')
    if (follow) $('.dm-log').scrollTop = $('.dm-log').scrollHeight
  }
  function stop() {
    if (!room) return
    clearInterval(room.timer)
    const list = document.querySelector('.dm-list')
    if (!room.review && list && view()) updateMarkup(list, rows())
    clearTimeout(room.readTimer)
    window.visualViewport?.removeEventListener('resize', fit)
    window.visualViewport?.removeEventListener('scroll', fit)
    delete D.dataset.thread
    D.classList.remove('dm-room')
    D.style.removeProperty('--visible')
    D.style.removeProperty('--offset')
    room = null
  }
  function firstUnseen(t) {
    return t.messages.findIndex((m) => m.from !== view().me.id && !m.seen)
  }
  function show(t, reportId) {
    if (!t) {
      close()
      return
    }
    close()
    const review = !!reportId
    room = {
      data: t,
      review,
      reportId,
      firstUnread: review ? -1 : firstUnseen(t),
      epoch: 0,
      match: 0,
    }
    if (!review) D.dataset.thread = t.id
    D.classList.add('dm-room')
    D.setAttribute('aria-labelledby', 'dialog-heading')
    D.innerHTML = `<div class="dm-top">
      ${action('back', tr('Назад', 'Back'), 'close')}
      ${review ? '' : avatar(t.peer)}
      <div class="dm-info"><h2 id="dialog-heading">${review ? e(t.reporter) + ' · ' + e(t.reported) : e(t.peer.name)}</h2>
      <span class="dm-status">${review ? tr('Проверка жалобы', 'Report review') : ''}</span></div>
      ${action('search', tr('Поиск в чате', 'Search chat'), 'dmSearch')}
      ${review ? '' : action('dots', tr('Действия', 'Actions'), 'dmMenu', '', 'dm-menu')}</div>
      <div class="dm-context">${ic(review ? 'shield' : 'document')}<div><strong>${e(t.title)}</strong>${review ? `<span>${e(t.reporter)} → ${e(t.reported)} · ${e(t.reason)}</span>` : ''}</div></div>
      <div class="dm-search" hidden><input type="search" placeholder="${tr('Найти сообщение', 'Find a message')}" aria-label="${tr('Найти сообщение', 'Find a message')}"><small></small>${action('chevron', tr('Назад', 'Previous'), 'dmPrev', '', 'up')}${action('chevron', tr('Далее', 'Next'), 'dmNext')}${action('x', tr('Закрыть поиск', 'Close search'), 'dmSearch')}</div>
      <div class="dm-body"><div class="dm-log" role="log" tabindex="0"></div>
      ${b(ic('chevron') + '<i></i><span class="sr">' + tr('Вниз', 'Scroll down') + '</span>', 'dmDown', '', 'dm-down')}</div>
      <div class="dm-tools" hidden></div><div class="dm-compose"></div>`
    D.showModal()
    paint(true)
    fit()
    window.visualViewport?.addEventListener('resize', fit)
    window.visualViewport?.addEventListener('scroll', fit)
    $('.dm-log').onscroll = () => {
      if (!room) return
      scrollState()
      if (!review && unread(room.data)) {
        clearTimeout(room.readTimer)
        room.readTimer = setTimeout(poll, 260)
      }
    }
    if (!demo) {
      room.timer = setInterval(poll, review ? 6000 : 2000)
      if (!review) poll()
    } else if (!review && unread(t))
      sync({ op: 'seen', id: t.id }).then(() => update(t.id))
  }
  function update(id, bottom = false) {
    if (room && !room.review && room.data.id === id) {
      const t = view()?.threads.find((t) => t.id === id)
      if (!t) return close()
      ++room.epoch
      room.data = t
      paint(false, bottom)
    }
  }
  async function poll() {
    const r = room
    if (!r || demo || document.hidden || r.polling || r.sending) return
    const t = r.data,
      epoch = r.epoch
    r.polling = true
    try {
      if (r.review) {
        const fresh = await request({
          op: 'reviewChat',
          id: r.reportId,
          refresh: true,
          count: t.messages.length,
          version: t.version,
        })
        if (room !== r) return
        if (!fresh.unchanged) {
          r.data = fresh
          paint()
        }
        return
      }
      let through = -1
      if (unread(t)) {
        const log = $('.dm-log'),
          limit = log.getBoundingClientRect().bottom + 1
        if (atEnd()) through = t.messages.length - 1
        else
          for (const row of log.querySelectorAll('.dm-line')) {
            if (row.getBoundingClientRect().bottom > limit) break
            through = Number(row.dataset.index)
          }
      }
      const result = await request({
        op: 'chatPoll',
        id: t.id,
        version: t.version || 0,
        count: t.messages.length,
        through,
        typing: Date.now() - r.typed < 3600 && !!$('.dm-write')?.value.trim(),
      })
      if (room !== r || epoch !== r.epoch || r.sending) return
      t.peer.online = result.online
      r.typing = result.typing
      if (result.messages) {
        t.messages = result.messages
        t.version = result.version
        paint()
        const threads = view().threads
        threads.sort((a, b) => b.messages.at(-1).at - a.messages.at(-1).at)
        render()
      } else status()
    } catch (error) {
      if (room !== r) return
      if (r.review || error.status === 400 || error.status === 403) {
        close()
        if (view()) sync().catch(() => {})
        if (!error.shown) toast(error.message)
      } else $('.dm-status').textContent = tr('Соединение…', 'Connecting…')
    } finally {
      r.polling = false
    }
  }
  async function review(id) {
    const previous = D.firstChild
    const result = await request({ op: 'reviewChat', id })
    if (
      D.firstChild === previous &&
      !D.open &&
      !document.hidden &&
      view()?.rights.review
    )
      show(result, id)
  }
  function saveDraft() {
    const input = $('.dm-write')
    if (!input) return
    const key = draftKey(room.data)
    if (input.value || room.replyTo != null)
      drafts.set(key, { text: input.value, replyTo: room.replyTo })
    else drafts.delete(key)
  }
  async function send(f) {
    const r = room
    if (!r || r.review || r.sending || r.data.id !== f.dataset.id) return
    const input = $('.dm-write'),
      text = input.value.trim(),
      replyTo = r.replyTo
    if (!text) return
    const key = draftKey(r.data),
      body = JSON.stringify([text, replyTo])
    if (r.pending?.body !== body)
      r.pending = { body, nonce: crypto.randomUUID() }
    r.sending = true
    r.epoch++
    try {
      await sync({
        op: 'send',
        id: r.data.id,
        text,
        replyTo,
        nonce: r.pending.nonce,
      })
      r.pending = null
      if (room !== r) {
        const draft = drafts.get(key)
        if (draft?.text.trim() === text && draft.replyTo === replyTo)
          drafts.delete(key)
        return
      }
      if (input.value.trim() === text && replyTo === r.replyTo) input.value = ''
      r.replyTo = undefined
      r.typed = 0
      replyPreview()
      resize()
      saveDraft()
      update(r.data.id, true)
    } finally {
      r.sending = false
    }
  }
  function showActions(i) {
    const t = room.data,
      m = t.messages[i]
    if (!m || room.review) return
    const current = m.reactions?.[view().me.id]
    room.selected = i
    showTools(`<div class="dm-reactions">${reactions.map((emoji) => b(emoji, 'dmReact', emoji, emoji === current ? 'chosen' : '')).join('')}</div>
      <div class="dm-choices">${$('.dm-write') ? b(ic('reply') + tr('Ответить', 'Reply'), 'dmReply', i) : ''}
      ${b(ic('copy') + tr('Копировать', 'Copy'), 'dmCopy', i)}
      ${m.from !== view().me.id ? b(ic('flag') + tr('Жалоба', 'Report'), 'dmFlag', i, 'red') : ''}
      ${action('x', tr('Закрыть', 'Close'), 'dmHide')}</div>`)
  }
  async function act(k, id, el) {
    if (k === 'dmUnread') {
      onlyNew = !onlyNew
      render()
      return
    }
    if (!room) return
    const r = room,
      t = r.data
    if (k === 'dmSearch') {
      hideTools()
      const box = $('.dm-search')
      box.hidden = !box.hidden
      if (!box.hidden) box.querySelector('input').focus()
      return
    }
    if (k === 'dmPrev' || k === 'dmNext') return search(k === 'dmPrev' ? -1 : 1)
    if (k === 'dmJump') return jump(Number(id))
    if (k === 'dmDown') {
      $('.dm-log').scrollTop = $('.dm-log').scrollHeight
      return
    }
    if (r.review) return
    if (k === 'dmMenu') {
      if (!$('.dm-tools').hidden) return hideTools()
      el.setAttribute('aria-expanded', 'true')
      showTools(`<div class="dm-options">${t.messages.some((m) => m.from === t.to) ? b(ic('rating') + (t.myScore ? tr('Ваша оценка', 'Your rating') + ' · ' + t.myScore : tr('Оценить общение', 'Rate conversation')), 'rate', t.id) : ''}
        ${b(ic('flag') + tr('Пожаловаться', 'Report'), 'reportChat', t.id)}
        ${b(ic('invisible') + tr('Заблокировать', 'Block'), 'blockChat', t.id, 'red')}</div>`)
      return
    }
    if (k === 'dmActions') return showActions(Number(id))
    hideTools()
    if (k === 'dmReply' || k === 'dmCancel') {
      r.replyTo = k === 'dmReply' ? Number(id) : undefined
      replyPreview()
      saveDraft()
      $('.dm-write').focus()
    } else if (k === 'dmCopy') {
      await navigator.clipboard.writeText(t.messages[id].text)
      toast(tr('Скопировано', 'Copied'))
    } else if (k === 'dmReact') {
      const message = r.selected
      r.epoch++
      await sync({
        op: 'react',
        id: t.id,
        message,
        reaction:
          t.messages[message].reactions?.[view().me.id] === id ? '' : id,
      })
      update(t.id)
    }
  }
  document.addEventListener('input', (ev) => {
    if (ev.target.matches('.dm-find input')) {
      listQuery = ev.target.value
      updateMarkup(document.querySelector('.dm-list'), rows())
    }
    if (ev.target.matches('.dm-write')) {
      room.typed = Date.now()
      resize()
      saveDraft()
    }
    if (ev.target.matches('.dm-search input')) search()
  })
  D.addEventListener('keydown', (ev) => {
    if (!room || ev.isComposing) return
    if (ev.key === 'Escape' && !$('.dm-tools').hidden) {
      ev.preventDefault()
      hideTools()
      return
    }
    if (ev.key !== 'Enter') return
    if (
      ev.target.matches('.dm-write') &&
      !ev.shiftKey &&
      matchMedia('(pointer:fine)').matches
    ) {
      ev.preventDefault()
      if (!$('.dm-send').disabled) ev.target.form.requestSubmit($('.dm-send'))
    } else if (ev.target.matches('.dm-search input')) {
      ev.preventDefault()
      search(-1)
    } else if (ev.target.matches('.dm-bubble')) {
      ev.preventDefault()
      ev.target.click()
    }
  })
  D.addEventListener('click', (ev) => {
    if (!room || ev.target.closest('.dm-tools,.dm-menu,.dm-bubble')) return
    hideTools()
  })
  document.addEventListener('visibilitychange', () => {
    if (room?.review && document.hidden) close()
    else if (room && !document.hidden) poll()
  })
  return {
    list,
    show,
    stop,
    update,
    review,
    act,
    send,
    reset() {
      drafts.clear()
      listQuery = ''
      onlyNew = false
    },
  }
}
