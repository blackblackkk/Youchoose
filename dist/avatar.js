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
          choice('Карий', 'Brown', '#74513b'),
          choice('Зелёный', 'Green', '#52624a'),
          choice('Серо-голубой', 'Blue gray', '#526b79'),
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
const faces = [
  'M67 88Q67 54 100 52Q133 54 133 88L130 115Q127 138 100 150Q73 138 70 115Z',
  'M63 87Q64 56 100 54Q135 56 137 87L135 113Q132 139 100 147Q66 140 65 113Z',
  'M66 79Q70 52 100 51Q130 53 134 79L131 124Q120 145 100 147Q80 145 69 124Z',
  'M69 82Q69 51 100 50Q130 52 131 82L128 117Q124 143 100 154Q76 143 72 117Z',
]
const hairFront = [
  'M65 98L62 79Q65 55 87 49Q114 43 135 63L139 82L132 96L129 76Q110 69 87 79L73 76Z',
  'M65 102L61 80Q60 57 83 48Q103 39 120 47Q133 51 139 65L136 94L130 79Q111 78 90 61Q80 78 68 83Z',
  'M64 98Q55 95 59 83Q52 72 61 66Q57 54 69 52Q72 41 85 43Q94 35 103 43Q115 37 124 48Q140 47 141 59Q150 65 141 75Q146 89 136 96L129 76Q118 77 110 68Q97 77 87 70Q79 80 70 78Z',
  'M64 108Q57 80 66 64Q78 43 103 46Q133 46 141 74Q143 94 137 110L128 89L122 67Q105 80 73 83Z',
  'M63 113Q54 78 69 58Q80 43 102 44Q135 44 143 76Q145 90 137 113L131 82Q114 76 101 62Q87 79 72 87Z',
  'M67 101Q59 88 64 69Q68 48 94 46Q123 46 135 67Q141 82 133 99L129 82Q120 72 111 63Q99 76 73 81Z',
  'M67 89Q63 70 73 59Q82 50 99 50Q122 50 131 67L133 88Q126 69 101 67Q77 67 67 89Z',
  '',
]
const hairBack = [
  '',
  '',
  '',
  'M63 73Q73 46 100 49Q137 50 141 79L145 135Q134 145 122 143L77 143Q59 147 55 134Z',
  'M62 75Q70 43 105 45Q139 50 144 77L153 162Q150 179 133 175L63 174Q47 171 49 150Z',
  'M84 54C71 45 77 24 96 24C117 21 128 39 118 55Z',
  '',
  '',
]
const brows = [
  'M76 95Q84 90 92 94M108 94Q116 90 124 95',
  'M76 94L92 94M108 94L124 94',
  'M76 95Q83 87 92 94M108 94Q117 87 124 95',
]
const frames = [
  '',
  '<circle cx="84" cy="104" r="13"/><circle cx="116" cy="104" r="13"/><path d="M97 103Q100 100 103 103"/>',
  '<rect x="70" y="95" width="26" height="19" rx="5"/><rect x="104" y="95" width="26" height="19" rx="5"/><path d="M96 102Q100 100 104 102"/>',
]
export function avatarArt(value, label) {
  const a = avatarRecipe(value)
  if (!a) return ''
  // The caller supplies an internal, fixed localized label.
  const aria = label === 'Avatar' ? 'Avatar' : 'Аватар'
  const color = (key) => optionsFor[key][a[key]].color
  const skin = color('skin'),
    hair = color('tone'),
    iris = color('eyes'),
    cloth = color('clothes'),
    background = color('backdrop')
  const border = tint(skin, -24),
    ink = tint(hair, -20)
  const beard = [
    '',
    `<path d="M70 115Q75 143 100 149Q126 142 130 115Q120 137 100 135Q80 137 70 115Z" fill="${hair}" opacity=".28"/>`,
    `<path d="M84 127Q88 119 100 123Q112 119 116 127Q105 128 100 126Q94 128 84 127Z" fill="${hair}"/>`,
    `<path d="M69 111Q72 129 84 132Q89 121 100 125Q111 121 116 132Q128 129 131 111L129 133Q124 150 100 155Q76 150 71 133Z" fill="${hair}"/><path d="M92 132Q100 134 108 132" fill="none" stroke="${tint(skin, -8)}" stroke-width="1.5" opacity=".8"/>`,
  ][a.beard]
  return `<svg role="img" aria-label="${aria}" class="avatar avatar-drawn" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <path fill="${background}" d="M0 0h200v200H0z"/>
  <circle cx="100" cy="95" r="74" fill="none" stroke="${tint(background, 29)}" stroke-width="1.5"/>
  <circle cx="100" cy="95" r="67" fill="${tint(background, 13)}"/>
  <path fill="${hair}" d="${hairBack[a.hair]}"/>
  <path fill="${cloth}" d="M15 213Q17 184 40 170L74 157H126L160 170Q183 184 185 213Z"/>
  <path fill="${tint(cloth, -19)}" d="M100 178Q126 169 126 158L152 166Q147 198 139 213H66Q59 196 51 166L74 158Q76 170 100 178Z"/>
  <path fill="${skin}" d="M83 135H117L119 158L129 162Q100 186 71 162L81 158Z"/>
  <path fill="${border}" opacity=".58" d="M83 135H117L118 153Q100 161 82 153Z"/>
  <ellipse cx="67" cy="106" rx="7" ry="12" fill="${skin}"/>
  <ellipse cx="133" cy="106" rx="7" ry="12" fill="${border}"/>
  <path fill="${skin}" d="${faces[a.face]}"/>
  <path d="M125 71Q138 96 126 122Q119 140 104 146Q134 120 125 71Z" fill="${border}" opacity=".40"/>
  <path fill="${hair}" d="${hairFront[a.hair]}"/>
  ${a.hair < 6 ? `<path d="M72 66Q87 48 108 49" stroke="${tint(hair, 28)}" stroke-width="2.3" stroke-linecap="round" fill="none" opacity=".48"/>` : ''}
  <path d="${brows[a.brow]}" stroke="${ink}" stroke-width="${a.brow === 2 ? 3.2 : 2.4}" fill="none" stroke-linecap="round"/>
  <path d="M76 104Q84 97 92 104Q84 109 76 104ZM108 104Q116 97 124 104Q116 109 108 104Z" fill="#faf6f0"/>
  <circle cx="84" cy="103.5" r="3.3" fill="${iris}"/><circle cx="116" cy="103.5" r="3.3" fill="${iris}"/>
  <path d="M76 103Q84 97 92 103M108 103Q116 97 124 103" stroke="${ink}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <path d="M99 102L96 115Q99 118 104 115M91 127Q99 131 109 126" fill="none" stroke="${tint(skin, -55)}" stroke-width="1.6" stroke-linecap="round"/>
  ${beard}<g fill="none" stroke="#262528" stroke-width="2.6">${frames[a.glasses]}</g></svg>`
}
