export function landing({ tr, b, ic, picker }) {
  const title = tr('Найдите своего', 'Find your')
  const noun = tr('человека', 'person')
  const signIn = b(tr('Войти', 'Sign in'), 'signin', '', 'yf-sign')
  const start = b(
    tr('Начать', 'Get started') + ic('arrow'),
    'signup',
    '',
    'yf-start',
  )
  const text = tr(
    'Размещайте объявления, знакомьтесь и общайтесь с людьми по всему миру.',
    'Post a listing, meet new people and start conversations around the world.',
  )
  const spark = '<i class="yf-spark" aria-hidden="true"></i>'
  return {
    header: `<div><div class="yf-word"><img src="/youfound.svg" alt="You Found"></div>
      <div class="header-tools"><span class="age">18+</span>${picker}${signIn}</div></div>`,
    main: `<section class="yf-hero">
      <div class="yf-copy"><h1>${title}<em>${noun}</em></h1>
        <p>${text}</p>${start}</div>
      <div class="yf-art" aria-hidden="true">
        <div class="yf-orbit"></div><div class="yf-orbit second"></div>
        <img src="/lens.webp" alt="" width="960" height="960" fetchpriority="high">
        ${spark}${spark}${spark}
      </div>
    </section>
    <footer class="yf-foot"><span>© You Found</span>
      ${b(tr('Конфиденциальность', 'Privacy'), 'webPrivacy')}
      ${b(tr('Как это работает', 'How it works'), 'webAbout')}
    </footer>`,
  }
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
      : connect
        ? tr('Связать с сайтом', 'Link website account')
        : tr('С возвращением', 'Welcome back')
  const caption = signup
    ? tr(
        'Логин виден только вам. Сохраните пароль в браузере — восстановить его по почте пока нельзя.',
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
      tr('Логин', 'Login'),
      '',
      'text',
      'required autocomplete="username" autocapitalize="none" spellcheck="false" minlength="4" maxlength="32" placeholder="' +
        tr(
          'Латиница и цифры, от 4 символов',
          'At least 4 Latin letters or digits',
        ) +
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
  const help = tr('Уже есть анкета в Telegram?', 'Already use Telegram?')
  const button = setup
    ? tr('Сохранить', 'Save')
    : connect
      ? tr('Связать аккаунты', 'Link accounts')
      : signup
        ? tr('Продолжить', 'Continue')
        : tr('Войти', 'Sign in')
  const telegram =
    document.documentElement.dataset.webLogin !== 'off'
      ? '<a class="outline" href="/login">' +
        tr('Войти через Telegram', 'Sign in with Telegram') +
        '</a>'
      : '<details><summary>' +
        help +
        '</summary><p>' +
        tr(
          'Откройте Mini App и нажмите «Вход на сайте» в разделе «Профиль» → «Мой аккаунт» или на экране регистрации. Создайте логин и пароль, затем войдите здесь.',
          'Choose Website login from Profile → My account or on the registration screen in the Mini App. Set a login and password, then sign in here.',
        ) +
        '</p><a class="outline" rel="noopener" target="_blank" href="https://t.me/' +
        botName +
        '">' +
        tr('Открыть бота', 'Open bot') +
        '</a></details>'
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
    'Логин нужен для входа и не показывается участникам. Данные анкеты и объявления хранятся в общей базе сайта и Mini App. Фото профиля видно участникам после регистрации. Видео доступно только модераторам и удаляется из базы после решения. Удалить аккаунт можно в профиле.',
    'Your login stays private. Profiles and listings share one database with the Mini App. Members see your profile photo after registration. Only reviewers see your video and it is deleted after review. You can delete your account in your profile.',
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
