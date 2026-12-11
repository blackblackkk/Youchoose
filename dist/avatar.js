// Fixed SVG assets and numeric choices; no photos, uploads or user-supplied markup.
const choice = (ru, en, color) => ({ ru, en, color })
export const avatarGroups = [
  {
    id: 'face',
    ru: 'Лицо',
    en: 'Face',
    fields: [
      {
        key: 'face',
        ru: 'Форма лица',
        en: 'Face shape',
        options: [
          choice('Овал', 'Oval'),
          choice('Круг', 'Round'),
          choice('Угловатое', 'Angular'),
          choice('Удлинённое', 'Long'),
        ],
      },
      {
        key: 'skin',
        ru: 'Оттенок кожи',
        en: 'Skin tone',
        options: [
          choice('Фарфор', 'Porcelain', '#f4d8c8'),
          choice('Светлый', 'Fair', '#eac0a6'),
          choice('Персиковый', 'Peach', '#dca68a'),
          choice('Оливковый', 'Olive', '#bd8b69'),
          choice('Медный', 'Copper', '#a96e53'),
          choice('Каштановый', 'Chestnut', '#86503d'),
          choice('Глубокий', 'Deep', '#58372f'),
        ],
      },
      {
        key: 'eyes',
        ru: 'Цвет глаз',
        en: 'Eye color',
        options: [
          choice('Тёмно-карий', 'Dark brown', '#352926'),
          choice('Карий', 'Brown', '#94623b'),
          choice('Зелёный', 'Green', '#667a51'),
          choice('Серо-голубой', 'Blue gray', '#5a7c91'),
        ],
      },
    ],
  },
  {
    id: 'hair',
    ru: 'Волосы',
    en: 'Hair',
    fields: [
      {
        key: 'hair',
        ru: 'Причёска',
        en: 'Hairstyle',
        options: [
          choice('Короткие', 'Short'),
          choice('Пробор', 'Side part'),
          choice('Кудри', 'Curls'),
          choice('Каре', 'Bob'),
          choice('Длинные', 'Long'),
          choice('Пучок', 'Bun'),
          choice('Выбритые', 'Buzz cut'),
          choice('Без волос', 'Bald'),
        ],
      },
      {
        key: 'tone',
        ru: 'Цвет волос',
        en: 'Hair color',
        options: [
          choice('Чёрный', 'Black', '#262426'),
          choice('Шатен', 'Dark brown', '#51403a'),
          choice('Русый', 'Light brown', '#826a54'),
          choice('Рыжий', 'Auburn', '#a7593e'),
          choice('Блонд', 'Blond', '#c3a16f'),
          choice('Седой', 'Gray', '#a7a5a4'),
        ],
      },
    ],
  },
  {
    id: 'detail',
    ru: 'Детали',
    en: 'Details',
    fields: [
      {
        key: 'brow',
        ru: 'Брови',
        en: 'Brows',
        options: [
          choice('Мягкие', 'Soft'),
          choice('Прямые', 'Straight'),
          choice('Выразительные', 'Defined'),
        ],
      },
      {
        key: 'glasses',
        ru: 'Очки',
        en: 'Glasses',
        options: [
          choice('Без очков', 'None'),
          choice('Круглые', 'Round'),
          choice('Прямоугольные', 'Rectangular'),
        ],
      },
      {
        key: 'beard',
        ru: 'Усы и борода',
        en: 'Facial hair',
        options: [
          choice('Без бороды', 'None'),
          choice('Щетина', 'Stubble'),
          choice('Усы', 'Mustache'),
          choice('Борода', 'Beard'),
        ],
      },
    ],
  },
  {
    id: 'style',
    ru: 'Образ',
    en: 'Look',
    fields: [
      {
        key: 'clothes',
        ru: 'Одежда',
        en: 'Outfit',
        options: [
          choice('Опал', 'Opal', '#eeece7'),
          choice('Графит', 'Graphite', '#333336'),
          choice('Дымка', 'Mist', '#747578'),
          choice('Песок', 'Sand', '#9d8c77'),
        ],
      },
      {
        key: 'backdrop',
        ru: 'Фон',
        en: 'Backdrop',
        options: [
          choice('Жемчуг', 'Pearl', '#e4dfd8'),
          choice('Серебро', 'Silver', '#b9bdbe'),
          choice('Шампань', 'Champagne', '#d3bca4'),
          choice('Уголь', 'Charcoal', '#454447'),
        ],
      },
    ],
  },
]
export const avatarFields = avatarGroups.flatMap((group) => group.fields)
const limits = Object.fromEntries(
  avatarFields.map(({ key, options }) => [key, options.length]),
)
const optionsFor = Object.fromEntries(
  avatarFields.map(({ key, options }) => [key, options]),
)
export function avatarRecipe(value) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== avatarFields.length ||
    !avatarFields.every(
      ({ key }) =>
        Object.hasOwn(value, key) &&
        Number.isInteger(value[key]) &&
        value[key] >= 0 &&
        value[key] < limits[key],
    )
  )
    return null
  return Object.fromEntries(avatarFields.map(({ key }) => [key, value[key]]))
}
export function defaultAvatar(person) {
  const seed = Array.from(person?.name || '').reduce(
    (n, c) => n + c.codePointAt(0),
    0,
  )
  return {
    face: 0,
    skin: 2,
    eyes: 0,
    hair: person?.sex === 'w' ? 3 : 1,
    tone: 1,
    brow: 0,
    glasses: 0,
    beard: 0,
    clothes: 1,
    backdrop: seed % 3,
  }
}
// A restrained set of shoulder/background pairings keeps the silhouette readable.
const outfitPairs = [
  [0, 3],
  [0, 1],
  [1, 0],
  [1, 1],
  [1, 2],
  [2, 0],
  [2, 2],
  [3, 0],
  [3, 3],
]
export function randomAvatar(previous, person, rng = Math.random) {
  const pick = (items) => items[Math.floor(rng() * items.length)]
  const range = (key) => Array.from({ length: limits[key] }, (_, i) => i)
  const [clothes, backdrop] = pick(outfitPairs)
  const next = {
    face: pick(range('face')),
    skin: pick(range('skin')),
    eyes: pick(range('eyes')),
    hair: pick([0, 1, 2, 3, 4, 5, 6, 7]),
    tone: pick(range('tone')),
    brow: pick(range('brow')),
    glasses: pick([0, 0, 0, 0, 1, 2]),
    beard: person?.sex === 'w' ? 0 : pick([0, 0, 0, 1, 1, 2, 3]),
    clothes,
    backdrop,
  }
  if (previous && avatarFields.every(({ key }) => previous[key] === next[key]))
    next.face = (next.face + 1) % limits.face
  return next
}
function tint(hex, amount) {
  const channel = (i) =>
    Math.min(
      255,
      Math.max(0, Math.round(parseInt(hex.slice(i, i + 2), 16) + amount)),
    )
  return (
    '#' +
    [1, 3, 5].map((i) => channel(i).toString(16).padStart(2, '0')).join('')
  )
}
const heads = [
  {
    path: 'M66 86C66 62 80 50 100 50C120 50 134 62 134 86L131 112C129 135 113 149 100 151C87 149 71 135 69 112Z',
    ears: 67,
    scale: 1,
    jaw: 1,
  },
  {
    path: 'M65 86C65 63 80 51 100 51C120 51 135 63 135 86L139 107C140 127 125 142 100 144C75 142 60 127 61 107Z',
    ears: 64,
    scale: 1.07,
    jaw: 1.08,
  },
  {
    path: 'M65 85Q65 62 80 54Q100 44 120 54Q135 62 135 85L133 112L132 135L117 149L83 149L68 135L67 112Z',
    ears: 66,
    scale: 1.01,
    jaw: 1.13,
  },
  {
    path: 'M70 83C70 58 82 44 100 44C118 44 130 58 130 83L127 114C126 142 116 159 100 163C84 159 74 142 73 114Z',
    ears: 69,
    scale: 0.93,
    jaw: 0.91,
  },
]
const hairFront = [
  'M65 99L62 78Q62 60 77 51Q96 44 117 48Q134 53 138 69L136 94L130 84L127 70Q116 77 101 73Q83 68 75 78L68 95Z',
  'M64 99Q59 88 61 74Q62 55 80 45Q96 37 121 43Q137 50 140 65L136 92L130 82Q108 84 89 59Q83 74 71 78Z',
  'M64 98Q55 95 59 83Q52 72 61 66Q57 54 69 52Q72 41 85 43Q94 35 103 43Q115 37 124 48Q140 47 141 59Q150 65 141 75Q146 89 136 96L129 76Q118 77 110 68Q97 77 87 70Q79 80 70 78Z',
  'M66 111Q55 95 60 75Q67 44 102 45Q134 45 140 73L140 107L133 121L128 86L122 67Q105 80 73 83L68 111Z',
  'M65 112Q54 86 65 64Q76 43 102 46Q132 42 143 72Q149 90 136 114L130 83Q112 79 101 61Q91 76 72 86Z',
  'M67 101Q59 88 64 69Q68 48 94 46Q123 46 135 67Q141 82 133 99L129 82Q120 72 111 63Q99 76 73 81Z',
  'M67 88Q64 68 75 57Q83 48 99 48Q121 48 131 64L133 87L130 81Q124 67 100 66Q77 67 70 82Z',
  '',
]
const hairBack = [
  '',
  '',
  '',
  'M64 66Q75 45 101 48Q141 47 145 79L146 133Q133 144 119 141L79 141Q60 143 54 133Z',
  'M63 70Q74 42 105 45Q139 46 146 77Q147 113 155 150Q156 164 161 173Q145 183 131 171Q111 179 100 172Q77 183 59 172Q51 173 43 167Q54 150 56 119Z',
  'M84 55C70 43 78 25 96 24C115 20 130 34 121 51Q114 60 103 56Z',
  '',
  '',
]
const hairLines = [
  'M73 66Q86 53 106 54Q122 54 131 64M85 65Q101 58 124 64',
  'M92 49Q114 48 129 61M92 54Q108 66 128 70M70 65Q78 53 87 51',
  'M68 64Q70 58 77 58M80 53Q83 46 92 48M96 48Q102 44 107 50M114 53Q121 49 126 55M130 61Q136 62 137 68',
  'M67 81Q71 57 99 53M78 75Q105 67 118 58M134 79L136 120',
  'M98 54Q77 61 69 80M105 54Q127 58 137 82M135 105Q140 137 148 157',
  'M72 70Q81 55 98 52M109 51Q125 58 131 72M88 37Q100 28 111 35',
  'M74 67Q84 54 101 54Q119 54 126 68',
  '',
]
const brows = [
  'M75 95Q83 90 91 94M109 94Q117 90 125 95',
  'M75 95Q83 93 92 94M108 94Q117 93 125 95',
  'M75 96Q83 86 92 93M108 93Q117 86 125 96',
]
const glassesFront = [
  '',
  '<circle cx="84" cy="104" r="13"/><circle cx="116" cy="104" r="13"/><path d="M97 103Q100 100 103 103"/>',
  '<rect x="70" y="95" width="27" height="19" rx="4"/><rect x="103" y="95" width="27" height="19" rx="4"/><path d="M97 102H103"/>',
]
const stubble = Array.from({ length: 42 }, (_, i) => {
  const x = 75 + ((i * 13.41) % 50),
    y = 131 + ((i * 7.61) % 19)
  return y < 150 - ((x - 100) / 25) ** 2 * 18 &&
    (y > 135 || Math.abs(x - 100) > 10)
    ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 3 === 0 ? '.83' : '.56'}"/>`
    : ''
}).join('')
export function avatarArt(value, label) {
  const a = avatarRecipe(value)
  if (!a) return ''
  const aria = label === 'Avatar' ? 'Avatar' : 'Аватар'
  const color = (key) => optionsFor[key][a[key]].color
  const head = heads[a.face]
  const skin = color('skin'),
    hair = color('tone'),
    iris = color('eyes')
  const cloth = color('clothes'),
    background = color('backdrop')
  const shadow = tint(skin, -22),
    feature = tint(skin, -46)
  const ink = tint(hair, -16),
    browColor = tint(hair, a.tone > 3 ? -34 : -7)
  const lower =
    'translate(100 130) scale(' + head.jaw + ' 1) translate(-100 -130)'
  const middle =
    'translate(100 0) scale(' + head.scale + ' 1) translate(-100 0)'
  const beard = [
    '',
    `<path d="M74 121Q77 140 100 150Q123 140 126 121Q126 143 100 150Q75 145 74 121Z" fill="${ink}" opacity=".21"/><g fill="${ink}" opacity=".62">${stubble}</g>`,
    `<path d="M84 128Q88 122 96 122Q100 125 104 122Q112 122 116 128Q108 131 100 128Q92 131 84 128Z" fill="${hair}"/>`,
    `<path d="M72 114Q76 126 84 131L88 128Q94 125 100 126Q106 125 112 128L116 131Q124 126 128 114L128 132Q122 150 100 157Q78 150 72 132Z" fill="${hair}"/><path d="M79 133Q85 146 100 150M120 133Q115 146 106 149" fill="none" stroke="${tint(hair, 25)}" stroke-width="1.2" stroke-linecap="round" opacity=".5"/><path d="M94 133Q100 135 106 132" fill="none" stroke="${tint(skin, -9)}" stroke-width="1.6" stroke-linecap="round"/>`,
  ][a.beard]
  return `<svg role="img" aria-label="${aria}" class="avatar avatar-drawn" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <path fill="${background}" d="M0 0h200v200H0z"/>
  <circle cx="100" cy="95" r="73" fill="none" stroke="${tint(background, 29)}" stroke-width="1.25"/>
  <circle cx="100" cy="95" r="66" fill="${tint(background, 12)}"/>
  <path fill="${tint(hair, -11)}" d="${hairBack[a.hair]}"/>
  <path fill="${cloth}" d="M15 213Q17 184 40 170L74 157H126L160 170Q183 184 185 213Z"/>
  <path fill="${tint(cloth, -17)}" d="M100 178Q126 169 126 158L152 166Q147 198 139 213H66Q59 196 51 166L74 158Q76 170 100 178Z"/>
  <path fill="${skin}" d="M83 136H117L119 157Q122 160 129 162Q100 185 71 162Q78 160 81 157Z"/>
  <path fill="${shadow}" opacity=".55" d="M83 136H117L118 154Q100 161 82 153Z"/>
  <ellipse cx="${head.ears}" cy="106" rx="6.8" ry="10.9" fill="${skin}"/>
  <ellipse cx="${200 - head.ears}" cy="106" rx="6.8" ry="10.9" fill="${shadow}"/>
  <ellipse cx="${head.ears - 2}" cy="107" rx="2.1" ry="5.1" fill="${shadow}" opacity=".65"/>
  <path fill="${skin}" d="${head.path}"/>
  <path d="M119 77Q131 96 124 123Q117 143 106 146Q124 123 119 77Z" fill="${shadow}" opacity=".28"/>
  <path d="M72 104Q75 120 88 134" stroke="${tint(skin, 14)}" opacity=".42" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <path fill="${hair}" opacity="${a.hair === 6 ? '.53' : '1'}" d="${hairFront[a.hair]}"/>
  ${a.hair !== 7 ? `<path d="${hairLines[a.hair]}" stroke="${tint(hair, 33)}" stroke-width="${a.hair === 6 ? '1.1' : '1.8'}" stroke-linecap="round" fill="none" opacity=".56"/>` : ''}
  <g transform="${middle}">
    <path d="${brows[a.brow]}" stroke="${browColor}" stroke-width="${[2.2, 2.7, 3.8][a.brow]}" fill="none" stroke-linecap="round"/>
    <path d="M76 104Q84 98 92 104Q84 109 76 104ZM108 104Q116 98 124 104Q116 109 108 104Z" fill="#f3ece7"/>
    <circle cx="84" cy="103.6" r="3.6" fill="${iris}"/><circle cx="116" cy="103.6" r="3.6" fill="${iris}"/>
    <circle cx="84" cy="103.7" r="1.5" fill="#211e21"/><circle cx="116" cy="103.7" r="1.5" fill="#211e21"/>
    <path d="M76 103.5Q84 98 92 103.5M108 103.5Q116 98 124 103.5" stroke="${ink}" stroke-width="1.25" fill="none" stroke-linecap="round"/>
    <circle cx="83" cy="102.7" r=".7" fill="#fff"/><circle cx="115" cy="102.7" r=".7" fill="#fff"/>
  </g>
  <path d="M99 103L97 114Q98 117 103 115M91 127Q99 131 109 126" fill="none" stroke="${feature}" stroke-width="1.6" stroke-linecap="round"/>
  <g transform="${lower}">${beard}</g>
  ${a.glasses ? `<g transform="${middle}" stroke-linecap="round" stroke-linejoin="round"><path d="M65 99L71 101M129 101L135 99" stroke="#424044" stroke-width="1.9"/><g fill="none" stroke="#29282b" stroke-width="2.8">${glassesFront[a.glasses]}</g><g fill="none" stroke="#868387" opacity=".40" stroke-width="1.0" transform="translate(0 -.65)">${glassesFront[a.glasses]}</g></g>` : ''}
  </svg>`
}
