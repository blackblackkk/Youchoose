#!/usr/bin/env bash
# Stage the web service on a loopback port. Never activate polling or stop Render here.
set +x
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
fail() { printf '%s\n' "$1" >&2; exit 1; }
[[ ! -e .env && ! -L .env ]] || fail 'Файл .env уже есть. Настройки оставлены без изменений.'
command -v docker >/dev/null || fail 'Не найден Docker Engine. Установка остановлена.'
engine=(docker)
if ! docker info >/dev/null 2>&1; then
  engine=(sudo docker)
  "${engine[@]}" info >/dev/null
fi
"${engine[@]}" compose version
existing=$("${engine[@]}" ps -aq --filter label=com.docker.compose.project=youfound)
[[ -z $existing ]] || fail 'Проект youfound уже существует. Проверьте его состояние.'
port=3088
if command -v ss >/dev/null; then
  while [[ -n $(ss -H -ltn "sport = :$port") ]]; do
    ((++port < 3100)) || fail 'Выберите другой локальный порт.'
  done
fi
IFS= read -r -p 'Домен сайта без https:// (например app.example.org): ' host </dev/tty
[[ $host =~ ^([A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,63}$ ]] || fail 'Нужен домен без пути и номера порта.'
compose=("${engine[@]}" compose -f compose.timeweb.yaml -p youfound)
echo 'Введите значения из Render → youchoose-club → Environment. Ввод скрыт.'
for key in BOT_TOKEN DATABASE_URL ADMIN_IDS TG_CLIENT_SECRET; do
  IFS= read -rs -p "$key: " "$key" </dev/tty
  printf '\n'
  [[ -n ${!key} || $key == TG_CLIENT_SECRET ]] || fail "Нужно заполнить $key."
done
[[ $ADMIN_IDS =~ ^[0-9]+(,[0-9]+)*$ && $DATABASE_URL =~ ^postgres(ql)?:// ]] || fail 'Проверьте ADMIN_IDS и DATABASE_URL.'
MERCHANT='' PAY_KEY='' CHECKOUT_ENABLED=false
IFS= read -r -p 'Для этого проекта используются ключи Cryptomus? [y/N] ' pay </dev/tty
if [[ $pay == [Yy] ]]; then
  for key in MERCHANT PAY_KEY CHECKOUT_ENABLED; do
    IFS= read -rs -p "$key: " "$key" </dev/tty
    printf '\n'
  done
  [[ -n $MERCHANT && -n $PAY_KEY && $CHECKOUT_ENABLED =~ ^(true|false)$ ]] || fail 'Проверьте настройки Cryptomus.'
fi
ORIGIN="https://${host,,}"
YOUFOUND_ACTIVE=false
YOUFOUND_PORT=$port
keys=(ORIGIN BOT_TOKEN DATABASE_URL ADMIN_IDS TG_CLIENT_SECRET MERCHANT PAY_KEY CHECKOUT_ENABLED YOUFOUND_ACTIVE YOUFOUND_PORT)
for key in "${keys[@]}"; do
  [[ ${!key} != *"'"* && ${!key} != *$'\r'* && ${!key} != *'\'* ]] || fail "Для $key нужна ручная настройка."
done
(
  set -C
  for key in "${keys[@]}"; do printf "%s='%s'\n" "$key" "${!key}"; done > .env
)
unset "${keys[@]}"
"${compose[@]}" up -d --build --wait --wait-timeout 120
"${compose[@]}" exec -T app node -e '
  (async () => {
    for (const path of ["/healthz", "/", "/mini", "/admin"]) {
      const r = await fetch("http://127.0.0.1:3000" + path, {signal:AbortSignal.timeout(6000)})
      if (!r.ok) process.exit(1)
      console.log(path, r.status)
    }
  })().catch(() => process.exit(1))
'
printf 'You Found подготовлен на 127.0.0.1:%s. Опрос Telegram выключен. Оставьте Render включённым до проверки HTTPS.\n' "$port"
