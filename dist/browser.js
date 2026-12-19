const marks = {
  google:
    '<path d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.94c-.26 1.37-1.04 2.53-2.2 3.31v2.76h3.56c2.08-1.92 3.3-4.74 3.3-8.08ZM12 23c2.97 0 5.46-.98 7.28-2.67l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.87 0-5.3-1.94-6.17-4.55H2.15v2.84A11 11 0 0 0 12 23ZM5.83 14.08a6.6 6.6 0 0 1 0-4.16V7.08H2.15a11 11 0 0 0 0 9.84ZM12 5.37c1.62 0 3.06.56 4.2 1.65l3.14-3.14A10.53 10.53 0 0 0 12 1a11 11 0 0 0-9.85 6.08l3.68 2.84C6.7 7.31 9.13 5.37 12 5.37Z"/>',
  apple:
    '<path d="M17.1 1c.1 1.45-.53 2.78-1.35 3.7-.85.96-2.25 1.7-3.58 1.61-.17-1.36.52-2.82 1.32-3.66C14.36 1.68 15.91 1 17.1 1Zm3.94 16.3c-.48 1.14-.73 1.66-1.36 2.61-1.02 1.51-2.45 3.39-4.23 3.09-1.37-.24-1.89-.86-3.52-.86s-2.26.86-3.58.9c-1.7.04-3-1.73-4.03-3.24C1.4 15.57 1.1 9.9 4.86 7.65c1.57-.95 3.6-1.1 5.19-.53.79.27 1.5.68 2.13.68.68 0 1.75-.58 2.84-.81 2.13-.46 4.33.33 5.58 2.05-3.72 2.04-3.25 7.04.44 8.26Z"/>',
  telegram:
    '<path d="M21.87 2.92 1.95 10.6c-1.34.53-1.33 1.26-.24 1.6l5.08 1.59L18.6 6.34c.55-.35 1-.16.6.21l-9.57 8.66-.37 5.3c.54 0 .78-.24 1.07-.52l2.5-2.43 5.17 3.82c.95.53 1.63.25 1.87-.88l3.4-16.05c.35-1.4-.55-1.88-1.4-1.53Z"/>',
  mail: '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="m3.3 6.5 8.7 6.4 8.7-6.4"/></g>',
  down: '<path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" d="m6 9 6 6 6-6"/>',
}
const mark = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">' +
  marks[k] +
  '</svg>'
export function landing({
  tr,
  b,
  picker,
  providers = '',
  mini = false,
  canConnect = true,
}) {
  const available = providers.split(' ')
  const label = (provider) => tr('Войти через ', 'Sign in with ') + provider
  const socials = ['Google', 'Apple'].map((name) => {
    const key = name.toLowerCase(),
      content = mark(key) + label(name)
    return !mini && available.includes(key)
      ? {
          ready: true,
          html:
            '<a class="yf-provider" href="/auth/' +
            key +
            '">' +
            content +
            '</a>',
        }
      : {
          ready: false,
          html:
            '<button type="button" class="yf-provider pending" disabled>' +
            content +
            '<small>' +
            (mini && available.includes(key)
              ? tr('На сайте', 'On website')
              : tr('Скоро', 'Soon')) +
            '</small></button>',
        }
  })
  const primary = socials.filter((s) => s.ready).map((s) => s.html)
  const extra = socials.filter((s) => !s.ready).map((s) => s.html)
  const mail = b(
    mark('mail') + label('Email'),
    mini ? 'webConnect' : 'signin',
    '',
    'yf-provider yf-mail',
  )
  const tg = b(
    mark('telegram') +
      (mini
        ? tr('Продолжить через Telegram', 'Continue with Telegram')
        : label('Telegram')),
    mini ? 'chooseSex' : 'telegramLogin',
    '',
    'yf-provider',
  )
  primary.push(tg)
  if (!mini || canConnect) {
    if (primary.length < 3) primary.push(mail)
    else extra.unshift(mail)
  }
  const spark = '<i class="yf-spark" aria-hidden="true"></i>'
  return {
    header: `<div><div class="yf-brand"><img src="/youfound-icon.svg" alt=""><div class="yf-word"><img src="/youfound.svg" alt="You Found"></div></div>
      <div class="header-tools">${picker}</div></div>`,
    main: `    <section class="yf-hero">
      <h1>${tr('Найдите', 'Find')}<span><em>${tr('своего', 'your')}</em> ${tr('человека', 'person')}</span></h1>
      <p>${tr('Знакомьтесь по объявлениям и общайтесь с людьми по всему миру.', 'Meet through personal listings and start conversations around the world.')}</p>
      <div class="yf-providers">${primary.join('')}
        <div id="more-logins" hidden>${extra.join('')}</div>
      </div>
      <button class="yf-more" data-act="moreLogins" aria-controls="more-logins" aria-expanded="false"><span>${tr('Ещё', 'More')}</span><span>${tr('Свернуть', 'Show less')}</span>${mark('down')}</button>
      <footer class="yf-foot">${b(tr('Как это работает', 'How it works'), 'webAbout')}<span>·</span>${b(tr('Конфиденциальность', 'Privacy'), 'webPrivacy')}${mini ? '' : '<div class="yf-install-link">' + b(tr('На главный экран', 'Add to Home Screen'), 'webInstall') + '</div>'}<div>© 2026 You Found &nbsp;·&nbsp; 18+</div></footer>
    </section>
      <div class="yf-art" aria-hidden="true">
        <div class="yf-orbit"></div><div class="yf-orbit second"></div>
        <img src="/lens.webp" alt="" width="960" height="960" fetchpriority="high">
        ${spark}${spark}${spark}
      </div>`,
  }
}
export function homeScreenHelp(tr, android = false) {
  const section = (name, steps, open) =>
    '<details' + (open ? ' open' : '') + '><summary>' + name + '</summary><ol>' +
    steps.map((step) => '<li>' + step + '</li>').join('') + '</ol></details>'
  return '<div class="yf-install-help"><p>' +
    tr('Добавьте иконку You Found, чтобы открывать сайт одним касанием.',
      'Add the You Found icon to open the website in one tap.') + '</p>' +
    section('iPhone / iPad', [
      tr('Откройте youfound.in в Safari.', 'Open youfound.in in Safari.'),
      tr('Нажмите «Поделиться». В некоторых версиях Safari эта кнопка находится в меню страницы.',
        'Tap Share. In some Safari versions, Share is in the page menu.'),
      tr('Выберите «На экран Домой». Если пункт скрыт, проверьте «Изменить действия» внизу меню.',
        'Choose Add to Home Screen. If it is missing, check Edit Actions at the bottom of the menu.'),
      tr('Если есть переключатель «Открывать как веб‑приложение», включите его. Нажмите «Добавить».',
        'If Open as Web App is available, turn it on. Tap Add.'),
    ], !android) +
    section('Android', [
      tr('Откройте youfound.in в Chrome.', 'Open youfound.in in Chrome.'),
      tr('Нажмите ⋮ и найдите «Добавить на главный экран» или «Установить приложение».',
        'Tap ⋮ and look for Add to Home screen or Install app.'),
      tr('Выберите «Создать ярлык» или «Установить», если браузер предложит выбор, и подтвердите.',
        'Choose Create shortcut or Install if Chrome offers a choice, then confirm.'),
    ], android) + '</div>'
}

export function telegramForm({ tr, modal, form, inp, botName, b, ref }) {
  const referral = /^[0-9a-f-]{36}$/.test(ref || '')
  if (!referral && document.documentElement.dataset.webLogin !== 'off') {
    location.assign('/login')
    return
  }
  modal(
    tr('Вход через Telegram', 'Telegram sign-in'),
    '<p>' +
      (referral
        ? tr(
            'Откройте бота по кнопке ниже, нажмите «Запустить», затем отправьте /website, чтобы получить код. Если бот попросит, подпишитесь на канал.',
            'Open the bot using the button below, tap Start, then send /website to get your code. Join the channel if the bot asks you to.',
          )
        : tr(
            'Откройте бота и нажмите «Запустить». Если вы уже подписаны на канал, бот сразу пришлёт одноразовый код. Иначе подпишитесь и отправьте /website.',
            'Open the bot and tap Start. If you have not joined the channel, join and send /website to get your code.',
          )) +
      '</p>' +
      '<a class="outline" href="https://t.me/' +
      botName +
      (referral ? '?start=ref_' + ref : '?start=website') +
      '" target="_blank" rel="noopener noreferrer">' +
      mark('telegram') +
      tr('Получить код', 'Get code') +
      '</a>' +
      form(
        'telegramCode',
        inp(
          'code',
          tr('Код из бота', 'Code from the bot'),
          '',
          'text',
          'required autocomplete="one-time-code" spellcheck="false" autocapitalize="characters" maxlength="48" placeholder="XXXX XXXX XXXX"',
        ) +
          '<small>' +
          tr(
            'Код действует 5 минут. Не сообщайте его другим людям.',
            'The code expires in 5 minutes. Never share it.',
          ) +
          '</small><small class="yf-error" role="alert" hidden></small>',
        tr('Войти', 'Sign in'),
      ) +
      b(
        tr('Войти по email или логину', 'Use email or username'),
        'signin',
        '',
        'yf-switch',
      ),
    'browser-dialog',
  )
}

export function browserForm(op, { tr, b, tick, form, inp, modal, botName }) {
  const signup = op === 'signup',
    connect = op === 'webConnect',
    setup = op === 'webSetup'
  const create = signup || setup
  const head = signup
    ? tr('Создать аккаунт', 'Create account')
    : setup
      ? tr('Вход на сайте', 'Website login')
      : tr('С возвращением', 'Welcome back')
  const caption = signup
    ? tr(
        'Email или логин виден только вам. Сохраните пароль. Восстановление по почте пока недоступно.',
        'Your login is private. Save your password in your browser. Email recovery is unavailable.',
      )
    : setup
      ? tr(
          'Задайте логин и пароль для своей анкеты. Используйте их на сайте You Found.',
          'Set a login and password for this profile to use it on the website.',
        )
      : connect
        ? tr(
            'Введите данные своего аккаунта на сайте. Его анкета, подписка и переписка станут доступны в этом Telegram.',
            'Use your website credentials. Your profile, subscription and chats will become available to this Telegram account.',
          )
        : tr(
            'Войдите в свой аккаунт You Found.',
            'Sign in to your You Found account.',
          )
  const consent = connect
    ? tr(
        'Привязать мой профиль к этому Telegram',
        'Link my profile to this Telegram account',
      )
    : setup
      ? tr(
          'Разрешить вход в мою анкету по паролю',
          'Enable password login for my profile',
        )
      : tr(
          'Мне исполнилось 18 лет. Принимаю условия конфиденциальности.',
          'I am at least 18 and accept the privacy terms.',
        )
  const credentialFields =
    inp(
      'login',
      tr('Email или логин', 'Email or username'),
      '',
      'text',
      'required autocomplete="username" autocapitalize="none" spellcheck="false" minlength="4" maxlength="254" placeholder="' +
        tr('name@example.com', 'name@example.com') +
        '"',
    ) +
    inp(
      'password',
      tr('Пароль', 'Password'),
      '',
      'password',
      'required autocomplete="' +
        (create ? 'new-password' : 'current-password') +
        '" minlength="10" maxlength="128" placeholder="' +
        tr('От 10 символов', '10 or more characters') +
        '"',
    ) +
    (signup
      ? '<details><summary>' +
        tr('Условия конфиденциальности', 'Privacy terms') +
        '</summary><p>' +
        privacyText(tr) +
        '</p></details>'
      : '') +
    (op !== 'signin' ? tick('consent', consent, false, '1', 'required') : '') +
    '<small class="yf-error" role="alert" hidden></small>'

  const button = setup
    ? tr('Сохранить', 'Save')
    : signup
      ? tr('Продолжить', 'Continue')
      : tr('Войти', 'Sign in')
  const telegram = b(
    mark('telegram') + tr('Войти через Telegram', 'Sign in with Telegram'),
    'telegramLogin',
    '',
    'outline',
  )
  modal(
    head,
    '<p>' +
      caption +
      '</p>' +
      form(op, credentialFields, button) +
      (setup || connect
        ? ''
        : b(
            signup
              ? tr('Уже есть аккаунт? Войти', 'Have an account? Sign in')
              : tr('Создать аккаунт', 'Create account'),
            signup ? 'signin' : 'signup',
            '',
            'yf-switch',
          ) + telegram),
    'browser-dialog',
  )
}

export const privacyText = (tr) =>
  tr(
    'Email или логин нужен для входа и не показывается участникам. Данные анкеты и объявления хранятся в общей базе сайта и Mini App. Фото профиля видно участникам после регистрации. Видео доступно только модераторам и удаляется из базы после решения. При жалобе на чат администраторы и модераторы могут читать переписку в нём до закрытия жалобы. Для администрирования фиксируем запуски бота и действия в приложении. IP входа и примерное местоположение доступны администраторам за последние 30 дней. Удалить аккаунт можно в профиле.',
    'Your login stays private. Profiles and listings share one database with the Mini App. Members see your profile photo after registration. Only reviewers see your video and it is deleted after review. Admins and moderators may read a reported chat until the report is closed. We record bot starts and app activity. Admins can see login IPs and approximate locations for 30 days. You can delete your account in your profile.',
  )

export function reviewDialog({ tr, modal, request, bindPhoto, finish, toast }) {
  const pick = tr('Выбрать фото', 'Choose photo')
  modal(
    tr('Проверка анкеты', 'Profile review'),
    `<label class="photo-pick">${pick}<input type="file" accept="image/*" required></label>
     <canvas id="photo-preview" width="640" height="640" hidden></canvas>
     <p id="camera-task" role="status">${tr('Сначала выберите фото для анкеты.', 'First, select your profile photo.')}</p>
     <video id="camera-review" playsinline muted hidden></video>
     <button type="button" class="dark" id="record-action" disabled>${tr('Включить камеру', 'Enable camera')}</button>
     <button type="button" id="record-submit" class="dark" hidden>${tr('Отправить на проверку', 'Submit for review')}</button>
     <small>${tr('Запись длится 5 секунд. Звук не записывается.', '5 seconds of video, no audio.')}</small>`,
  )
  const canvas = document.querySelector('#photo-preview'),
    player = document.querySelector('#camera-review')
  const dialog = player.closest('dialog'),
    task = dialog.querySelector('#camera-task'),
    action = dialog.querySelector('#record-action'),
    submit = dialog.querySelector('#record-submit')
  let stream, recorder, challenge, url, timer, clip, countdown
  const stop = () => {
    clearTimeout(timer)
    clearInterval(countdown)
    if (recorder?.state === 'recording') recorder.stop()
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    player.srcObject = null
    if (url) URL.revokeObjectURL(url)
    url = null
  }
  bindPhoto(() => {
    action.disabled = canvas.hidden
    task.textContent = canvas.hidden
      ? pick
      : tr(
          'Включите камеру, чтобы получить задание.',
          'Enable the camera to see the prompt.',
        )
  })
  const retry = tr('Записать заново', 'Try again')
  const photo = dialog.querySelector('input[type=file]')
  function reset() {
    stop()
    player.hidden = true
    player.controls = false
    player.removeAttribute('src')
    action.textContent = retry
    action.disabled = false
    submit.hidden = true
    clip = null
    photo.disabled = false
  }
  action.onclick = async () => {
    action.disabled = true
    try {
      if (!stream) {
        reset()
        action.disabled = true
        photo.disabled = true
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
          throw Error()
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 640 },
          },
          audio: false,
        })
        if (!player.isConnected) return stop()
        player.srcObject = stream
        player.hidden = false
        await player.play()
        challenge = await request({ op: 'webChallenge' })
        if (!player.isConnected) return stop()
        const translations = [
          'Turn your head to the right and blink',
          'Raise two fingers next to your face',
          'Touch your chin and smile',
          'Turn your head to the left and smile',
        ]
        task.textContent = tr(challenge.task, translations[challenge.index])
        action.textContent = tr('Записать 5 секунд', 'Record 5 seconds')
        action.disabled = false
        return
      }
      const parts = []
      const mimeType = [
        'video/webm;codecs=vp8',
        'video/mp4',
        'video/webm',
      ].find((t) => MediaRecorder.isTypeSupported(t))
      recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: 1300000,
      })
      recorder.ondataavailable = (ev) => {
        if (ev.data.size) parts.push(ev.data)
      }
      recorder.onstop = () => {
        if (!player.isConnected) return
        stop()
        const blob = new Blob(parts, { type: recorder.mimeType })
        if (!blob.size || blob.size > 6500000) {
          reset()
          task.textContent = tr(
            'Попробуйте записать ещё раз.',
            'Please record again.',
          )
          return
        }
        clip = blob
        url = URL.createObjectURL(blob)
        player.src = url
        player.controls = true
        action.textContent = retry
        action.disabled = false
        submit.hidden = false
        task.textContent = tr(
          'Проверьте запись перед отправкой.',
          'Review the video before sending.',
        )
      }
      recorder.start()
      const start = Date.now()
      action.textContent = '5'
      countdown = setInterval(
        () =>
          (action.textContent = String(
            Math.max(1, 5 - Math.floor((Date.now() - start) / 1000)),
          )),
        200,
      )
      timer = setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop()
      }, 5000)
    } catch (err) {
      reset()
      task.textContent = tr(
        'Проверьте доступ к камере в настройках браузера и попробуйте ещё раз.',
        'Allow camera access in browser settings and try again.',
      )
    }
  }
  submit.onclick = async () => {
    if (!clip || canvas.hidden) return
    action.disabled = submit.disabled = true
    submit.setAttribute('aria-busy', 'true')
    try {
      const data = await new Promise((ok, fail) => {
        const reader = new FileReader()
        reader.onload = () => ok(reader.result)
        reader.onerror = fail
        reader.readAsDataURL(clip)
      })
      await request({
        op: 'webVideo',
        token: challenge.token,
        consent: true,
        image: canvas.toDataURL('image/jpeg', 0.88),
        video: data.split(',')[1],
      })
      if (player.isConnected) await finish()
    } catch (error) {
      if (!error.shown) toast(error.message)
    } finally {
      action.disabled = submit.disabled = false
      submit.removeAttribute('aria-busy')
    }
  }
  return stop
}
