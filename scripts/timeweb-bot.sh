#!/usr/bin/env bash
# Stage a single worker without interrupting the existing Render service.
set +x
set -euo pipefail
cd "$(dirname "$0")/.."
name=youchoose-bot
command -v docker >/dev/null || { echo "Для установки нужен Docker Engine."; exit 1; }
engine=(docker)
if ! docker info >/dev/null 2>&1; then
  engine=(sudo docker)
  "${engine[@]}" info >/dev/null
fi
if "${engine[@]}" container inspect "$name" >/dev/null 2>&1; then
  echo "Контейнер $name уже существует. Оставлен без изменений."
  exit 1
fi
image="youchoose-worker:$(git rev-parse --short=12 HEAD)"
git archive HEAD | "${engine[@]}" build --tag "$image" -
echo 'Вставьте значения из Render → youchoose-club → Environment. Ввод скрыт.'
for key in BOT_TOKEN DATABASE_URL ADMIN_IDS; do
  IFS= read -rs -p "$key: " "$key" </dev/tty
  printf '\n'
  [[ -n ${!key} && ${!key} != *$'\r'* ]] || { echo "Проверьте $key."; exit 1; }
done
config() {
  printf 'BOT_TOKEN=%s\nDATABASE_URL=%s\nADMIN_IDS=%s\n' "$BOT_TOKEN" "$DATABASE_URL" "$ADMIN_IDS"
}
args=(--env ORIGIN=https://youchoose-club.onrender.com --env-file /dev/stdin
      --cap-drop ALL --security-opt no-new-privileges --read-only
      --tmpfs /tmp:rw,noexec,nosuid,nodev,size=128m,mode=1777)
config | "${engine[@]}" run --rm "${args[@]}" "$image" node worker.mjs check
config | "${engine[@]}" create --name "$name" --restart=no --log-opt max-size=5m --log-opt max-file=3 \
  "${args[@]}" "$image" node worker.mjs start >/dev/null
unset BOT_TOKEN DATABASE_URL ADMIN_IDS
echo 'You Found подготовлен. Контейнер остановлен. Дождитесь отключения бота на Render.'
