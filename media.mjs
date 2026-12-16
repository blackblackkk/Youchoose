import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { spawn, execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { promisify } from 'node:util'
import { check } from './dist/core.js'

// A local seekable input also handles MP4s whose metadata follows the video.
export async function normalizeMedia(bytes, video = false, browser = false) {
  check(
    Buffer.isBuffer(bytes) &&
      bytes.length > 12 &&
      bytes.length <= (video ? 9000000 : 4000000),
    'Проверьте размер файла',
  )
  const webm = browser && video && bytes.readUInt32BE() === 0x1a45dfa3
  check(
    video
      ? webm || bytes.toString('latin1', 4, 8) === 'ftyp'
      : bytes.readUInt16BE() === 0xffd8,
    'Формат не поддерживается',
  )
  const dir = await mkdtemp('/tmp/yc-media-')
  try {
    const input = dir + '/source'
    await writeFile(input, bytes, { mode: 0o600 })
    const result = await transcode(input, video, webm, browser)
    if (browser && video) {
      const path = dir + '/normalized.mp4'
      await writeFile(path, Buffer.from(result.split(',')[1], 'base64'), {
        mode: 0o600,
      })
      const { stdout } = await promisify(execFile)(
        'ffprobe',
        [
          '-v',
          'error',
          '-show_entries',
          'format=duration',
          '-of',
          'csv=p=0',
          path,
        ],
        { timeout: 5000 },
      )
      check(
        Number(stdout) >= 4 && Number(stdout) <= 6.5,
        'Видео должно длиться 5 секунд. Запишите ещё раз.',
      )
    }
    return result
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
function transcode(input, video, webm, browser) {
  const args = [
    '-loglevel',
    'error',
    '-nostdin',
    '-protocol_whitelist',
    'file,pipe',
    '-threads',
    '1',
    '-max_pixels',
    '20000000',
    '-f',
    webm ? 'matroska' : video ? 'mov' : 'mjpeg',
    '-i',
    input,
    '-map',
    '0:v:0',
    '-an',
    '-sn',
    '-map_metadata',
    '-1',
    '-threads',
    '1',
    ...(video
      ? [
          '-t',
          '10',
          '-vf',
          browser
            ? 'fps=24,crop=min(iw\\,ih):min(iw\\,ih),scale=400:400,setsar=1'
            : 'scale=400:400',
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          'frag_keyframe+empty_moov+default_base_moof',
          '-f',
          'mp4',
        ]
      : [
          '-vf',
          'crop=min(iw\\,ih):min(iw\\,ih),scale=480:480',
          '-frames:v',
          '1',
          '-c:v',
          'mjpeg',
          '-q:v',
          '3',
          '-f',
          'image2pipe',
        ]),
    'pipe:1',
  ]
  return new Promise((resolve, reject) => {
    const child = spawn('ffmpeg', args, {
      timeout: 15000,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    const parts = []
    let size = 0
    const fail = () =>
      reject(Error('Не удалось обработать файл. Попробуйте ещё раз.'))
    child.on('error', fail)
    child.stdout.on('data', (chunk) => {
      size += chunk.length
      if (size > 6000000) child.kill('SIGKILL')
      else parts.push(chunk)
    })
    child.on('close', (code) => {
      if (code !== 0 || size < 100 || size > 6000000) return fail()
      resolve(
        (video ? 'data:video/mp4;base64,' : 'data:image/jpeg;base64,') +
          Buffer.concat(parts).toString('base64'),
      )
    })
  })
}
export async function savePhoto(db, u, data) {
  await db.query(
    'INSERT INTO portraits(id,image) VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET image=excluded.image',
    [u.id, data],
  )
  u.photo = randomUUID()
}
export async function dropPhoto(db, u) {
  await db.query('DELETE FROM portraits WHERE id=$1', [u.id])
  delete u.photo
}
