// Fixed SVG assets and numeric choices; no photos, uploads or user-supplied markup.
const choice = (ru, en, color) => ({ ru, en, color })
const lipField = {
  key: 'lips',
  ru: 'Цвет губ',
  en: 'Lip color',
  options: [
    choice('Без макияжа', 'No makeup', '#be8c7c'),
    choice('Розовый нюд', 'Rose nude', '#a76262'),
    choice('Терракота', 'Terracotta', '#ac503b'),
    choice('Розовое дерево', 'Rosewood', '#8e4758'),
    choice('Ягодный', 'Berry', '#7b324a'),
  ],
}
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
        ru: 'Борода',
        en: 'Beard',
        // Keep the original indices so saved avatars retain their other choices.
        options: [
          choice('Без бороды', 'Clean-shaven'),
          { legacy: true },
          { legacy: true },
          choice('Короткая борода', 'Short beard'),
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
export function avatarGroupsFor(sex) {
  if (sex !== 'w') return avatarGroups
  return avatarGroups.map((group) => {
    if (group.id === 'detail')
      return {
        ...group,
        fields: group.fields.map((field) =>
          field.key === 'beard' ? lipField : field,
        ),
      }
    if (group.id === 'face')
      return {
        ...group,
        fields: group.fields.map((field) =>
          field.key === 'face'
            ? {
                ...field,
                options: [
                  choice('Овал', 'Oval'),
                  choice('Круг', 'Round'),
                  choice('Сердце', 'Heart'),
                  choice('Удлинённое', 'Long'),
                ],
              }
            : field,
        ),
      }
    return group
  })
}
const limits = Object.fromEntries(
  avatarFields.map(({ key, options }) => [key, options.length]),
)
const optionsFor = Object.fromEntries(
  avatarFields.map(({ key, options }) => [key, options]),
)
export function avatarRecipe(value, sex) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    !Object.keys(value).every(
      (key) => Object.hasOwn(limits, key) || key === 'lips',
    ) ||
    (Object.hasOwn(value, 'lips') &&
      (!Number.isInteger(value.lips) ||
        value.lips < 0 ||
        value.lips >= lipField.options.length)) ||
    !avatarFields.every(
      ({ key }) =>
        Object.hasOwn(value, key) &&
        Number.isInteger(value[key]) &&
        value[key] >= 0 &&
        value[key] < limits[key],
    )
  )
    return null
  const recipe = Object.fromEntries(
    avatarFields.map(({ key, options }) => [
      key,
      options[value[key]].legacy ? 0 : value[key],
    ]),
  )
  if (sex === 'w') recipe.beard = 0
  if (sex !== 'm' && value.lips) recipe.lips = value.lips
  return recipe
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
    beard: person?.sex === 'w' ? 0 : pick([0, 0, 0, 0, 3]),
    clothes,
    backdrop,
  }
  if (person?.sex === 'w') {
    const lips = pick([0, 0, 0, 1, 1, 2, 3, 4])
    if (lips) next.lips = lips
  }
  if (
    previous &&
    avatarFields.every(({ key }) => previous[key] === next[key]) &&
    (previous.lips || 0) === (next.lips || 0)
  )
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
// Independently drawn jawlines, rather than a scaled copy of the other style.
const feminineHeads = [
  {
    path: 'M66 85C66 62 81 49 100 49C119 49 134 62 134 85C134 103 131 115 126 125C120 137 108 148 100 149C92 148 80 137 74 125C69 115 66 103 66 85Z',
    ears: 68,
    scale: 1,
    offset: 0,
  },
  {
    path: 'M64 87C64 63 81 50 100 50C119 50 136 63 136 87C140 105 136 120 127 129C119 138 110 142 100 143C90 142 81 138 73 129C64 120 60 105 64 87Z',
    ears: 65,
    scale: 1.07,
    offset: -2,
  },
  {
    path: 'M63 84C64 61 80 47 100 47C120 47 136 61 137 84C138 102 132 115 124 126C116 137 109 147 100 151C91 147 84 137 76 126C68 115 62 102 63 84Z',
    ears: 66,
    scale: 1.04,
    offset: 0,
  },
  {
    path: 'M69 84C69 58 82 44 100 44C118 44 131 58 131 84C131 106 129 125 122 138C117 149 108 158 100 160C92 158 83 149 78 138C71 125 69 106 69 84Z',
    ears: 70,
    scale: 0.94,
    offset: 2,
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
  'M81 57C71 45 77 27 96 24C115 20 131 34 123 52L119 61Q101 56 81 57Z',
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
export function avatarArt(value, label, sex) {
  const a = avatarRecipe(value, sex)
  if (!a) return ''
  const aria = label === 'Avatar' ? 'Avatar' : 'Аватар'
  const color = (key) => optionsFor[key][a[key]].color
  const feminine = sex === 'w'
  const head = (feminine ? feminineHeads : heads)[a.face]
  const skin = color('skin'),
    hair = color('tone'),
    iris = color('eyes')
  const cloth = color('clothes'),
    background = color('backdrop')
  const shadow = tint(skin, -22),
    feature = tint(skin, -46)
  const ink = tint(hair, -16),
    browColor = tint(hair, a.tone > 3 ? -34 : -7)
  const middle =
    'translate(100 ' +
    (head.offset ?? [0, -2, 0, 2][a.face]) +
    ') scale(' +
    head.scale +
    ' 1) translate(-100 0)'
  const neck = feminine
    ? 'M87 136H113L115 157Q117 160 123 161Q100 182 77 161Q83 160 85 157Z'
    : 'M83 136H117L119 157Q122 160 129 162Q100 185 71 162Q78 160 81 157Z'
  const neckShadow = feminine
    ? 'M87 136H113L114 154Q100 161 86 153Z'
    : 'M83 136H117L118 154Q100 161 82 153Z'
  const mouth = feminine
    ? `<path d="M90 127Q95 124 98 125L100 126L102 125Q105 124 110 127Q105 131 100 131Q95 131 90 127Z"
        fill="${a.lips ? lipField.options[a.lips].color : feature}" opacity="${a.lips ? '.9' : '.46'}"/>
      <path d="M90 127Q100 129.5 110 127" fill="none" stroke="${feature}" opacity=".72" stroke-width=".8" stroke-linecap="round"/>`
    : `<path d="M91 127Q99 131 109 126" fill="none" stroke="${feature}" stroke-width="1.6" stroke-linecap="round"/>`
  const chin = [151, 145, 149, 161][a.face]
  const side = [73, 70, 71, 76][a.face]
  const beard =
    !feminine && a.beard === 3
      ? `<path
    d="M${side} 119Q${side + 4} 127 85 130Q89 131 93 131Q100 135 107 131Q111 131 115 130Q${196 - side} 127 ${200 - side} 119L${199 - side} ${chin - 15}Q121 ${chin - 4} 100 ${chin}Q79 ${chin - 4} ${side + 1} ${chin - 15}Z"
    fill="${tint(hair, -7)}"/>
    <path d="M${side + 6} ${chin - 15}Q88 ${chin - 5} 100 ${chin - 4}" fill="none" stroke="${tint(hair, 32)}" opacity=".22" stroke-width="1.25" stroke-linecap="round"/>`
      : ''
  return `<svg role="img" aria-label="${aria}" class="avatar avatar-drawn" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <path fill="${background}" d="M0 0h200v200H0z"/>
  <circle cx="100" cy="95" r="73" fill="none" stroke="${tint(background, 29)}" stroke-width="1.25"/>
  <circle cx="100" cy="95" r="66" fill="${tint(background, 12)}"/>
  <path fill="${tint(hair, -11)}" d="${hairBack[a.hair]}"/>
  <path fill="${cloth}" d="M15 213Q17 184 40 170L74 157H126L160 170Q183 184 185 213Z"/>
  <path fill="${tint(cloth, -17)}" d="M100 178Q126 169 126 158L152 166Q147 198 139 213H66Q59 196 51 166L74 158Q76 170 100 178Z"/>
  <path fill="${skin}" d="${neck}"/>
  <path fill="${shadow}" opacity=".55" d="${neckShadow}"/>
  <ellipse cx="${head.ears}" cy="106" rx="6.8" ry="10.9" fill="${skin}"/>
  <ellipse cx="${200 - head.ears}" cy="106" rx="6.8" ry="10.9" fill="${shadow}"/>
  <ellipse cx="${head.ears - 2}" cy="107" rx="2.1" ry="5.1" fill="${shadow}" opacity=".65"/>
  <path fill="${skin}" d="${head.path}"/>
  <path d="M119 77Q131 96 124 123Q117 143 106 146Q124 123 119 77Z" fill="${shadow}" opacity=".28"/>
  <path d="M72 104Q75 120 88 134" stroke="${tint(skin, 14)}" opacity=".42" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <path fill="${hair}" opacity="${a.hair === 6 ? '.53' : '1'}" d="${hairFront[a.hair]}"/>
  ${a.hair !== 7 ? `<path d="${hairLines[a.hair]}" stroke="${tint(hair, 33)}" stroke-width="${a.hair === 6 ? '1.1' : '1.8'}" stroke-linecap="round" fill="none" opacity=".56"/>` : ''}
  <g transform="${middle}">
    <path d="${brows[a.brow]}" stroke="${browColor}" stroke-width="${(feminine ? [1.75, 2.2, 2.9] : [2.2, 2.7, 3.8])[a.brow]}" fill="none" stroke-linecap="round"/>
    <path d="M76 104Q84 98 92 104Q84 109 76 104ZM108 104Q116 98 124 104Q116 109 108 104Z" fill="#f3ece7"/>
    <circle cx="84" cy="103.6" r="3.6" fill="${iris}"/><circle cx="116" cy="103.6" r="3.6" fill="${iris}"/>
    <circle cx="84" cy="103.7" r="1.5" fill="#211e21"/><circle cx="116" cy="103.7" r="1.5" fill="#211e21"/>
    <path d="M76 103.5Q84 98 92 103.5M108 103.5Q116 98 124 103.5" stroke="${ink}" stroke-width="1.25" fill="none" stroke-linecap="round"/>
    <circle cx="83" cy="102.7" r=".7" fill="#fff"/><circle cx="115" cy="102.7" r=".7" fill="#fff"/>
  </g>
  <path d="${feminine ? 'M99.5 104L98 113Q98 115.5 102.5 114.5' : 'M99 103L97 114Q98 117 103 115'}" fill="none" stroke="${feature}" stroke-width="${feminine ? '1.25' : '1.6'}" stroke-linecap="round"/>
  ${mouth}
  ${beard}
  ${a.glasses ? `<g transform="${middle}" stroke-linecap="round" stroke-linejoin="round"><path d="M65 99L71 101M129 101L135 99" stroke="#424044" stroke-width="1.9"/><g fill="none" stroke="#29282b" stroke-width="2.8">${glassesFront[a.glasses]}</g><g fill="none" stroke="#868387" opacity=".40" stroke-width="1.0" transform="translate(0 -.65)">${glassesFront[a.glasses]}</g></g>` : ''}
  </svg>`
}
