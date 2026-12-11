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
// New fields are optional on the wire. Earlier saved portraits keep their choices.
const extras = {
  gaze: {
    key: 'gaze',
    ru: 'Форма глаз',
    en: 'Eye shape',
    options: [
      choice('Миндаль', 'Almond'),
      choice('Открытые', 'Open'),
      choice('Лисьи', 'Upturned'),
    ],
  },
  marks: {
    key: 'marks',
    ru: 'Особенности',
    en: 'Skin details',
    options: [
      choice('Без отметин', 'None'),
      choice('Веснушки', 'Freckles'),
      choice('Родинка', 'Beauty mark'),
      choice('На скуле', 'Cheek mole'),
    ],
  },
  smile: {
    key: 'smile',
    ru: 'Выражение',
    en: 'Expression',
    options: [
      choice('Спокойствие', 'Calm'),
      choice('Улыбка', 'Smile'),
      choice('Усмешка', 'Smirk'),
    ],
  },
  jewels: {
    key: 'jewels',
    ru: 'Украшения',
    en: 'Jewelry',
    options: [
      choice('Без украшений', 'None'),
      choice('Гвоздики', 'Studs'),
      choice('Кольца', 'Hoops'),
      choice('Подвески', 'Drops'),
    ],
  },
  collar: {
    key: 'collar',
    ru: 'Одежда',
    en: 'Outfit',
    options: [
      choice('Базовая', 'Classic'),
      choice('Жакет', 'Blazer'),
      choice('Высокий ворот', 'High neck'),
      choice('Рубашка', 'Shirt'),
    ],
  },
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
          choice('Вытянутое', 'Oblong'),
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
      extras.gaze,
      extras.marks,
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
          choice('Волны', 'Waves'),
          choice('Чёлка', 'Fringe'),
          choice('Объём', 'Volume'),
          choice('Зачёс', 'Swept back'),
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
          choice('Платина', 'Platinum', '#e4d7bf'),
          choice('Шоколад', 'Chocolate', '#683c30'),
          choice('Вишня', 'Cherry', '#793146'),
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
          choice('В оправе', 'Frames'),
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
          choice('Короткая', 'Short beard'),
          choice('Щетина', 'Stubble'),
          choice('Усы', 'Moustache'),
        ],
      },
      extras.smile,
      extras.jewels,
    ],
  },
  {
    id: 'style',
    ru: 'Образ',
    en: 'Look',
    fields: [
      extras.collar,
      {
        key: 'clothes',
        ru: 'Цвет одежды',
        en: 'Outfit color',
        options: [
          choice('Опал', 'Opal', '#eeece7'),
          choice('Графит', 'Graphite', '#333336'),
          choice('Дымка', 'Mist', '#747578'),
          choice('Песок', 'Sand', '#9d8c77'),
          choice('Бордо', 'Bordeaux', '#753445'),
          choice('Сапфир', 'Sapphire', '#2b415e'),
          choice('Хвоя', 'Pine', '#32544d'),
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
          choice('Роза', 'Rose', '#d1a49f'),
          choice('Шалфей', 'Sage', '#9aafa0'),
          choice('Туман', 'Fog', '#9eafc7'),
          choice('Сирень', 'Lilac', '#b6a8c3'),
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
                  choice('Вытянутое', 'Oblong'),
                ],
              }
            : field,
        ),
      }
    if (group.id === 'hair')
      return {
        ...group,
        fields: group.fields.map((field) =>
          field.key === 'hair'
            ? {
                ...field,
                options: field.options.map((option, i) =>
                  i === 7 ? { legacy: true } : option,
                ),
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
        (!Object.hasOwn(value, key) && Object.hasOwn(extras, key)) ||
        (Object.hasOwn(value, key) &&
          Number.isInteger(value[key]) &&
          value[key] >= 0 &&
          value[key] < limits[key]),
    )
  )
    return null
  const recipe = Object.fromEntries(
    avatarFields
      .filter(({ key }) => !Object.hasOwn(extras, key) || value[key] > 0)
      .map(({ key, options }) => [
        key,
        options[value[key]].legacy ? 0 : value[key],
      ]),
  )
  if (sex === 'w') {
    recipe.beard = 0
    // Older saved recipes still render; only the retired hair choice changes.
    if (recipe.hair === 7) recipe.hair = 0
  }
  if (sex !== 'm' && value.lips) recipe.lips = value.lips
  return recipe
}
export function defaultAvatar(person) {
  if (person?.sex === 'w' || person?.sex === 'm')
    return buildLook(person.sex, looks[0], 0).recipe
  return {
    face: 0,
    skin: 2,
    eyes: 0,
    hair: 1,
    tone: 1,
    brow: 0,
    glasses: 0,
    beard: 0,
    clothes: 1,
    backdrop: 0,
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
  [4, 0],
  [4, 4],
  [5, 6],
  [1, 5],
  [6, 2],
  [0, 7],
  [1, 7],
  [6, 5],
]
export function randomAvatar(previous, person, rng = Math.random) {
  const pick = (items) => items[Math.floor(rng() * items.length)]
  const range = (key) => Array.from({ length: limits[key] }, (_, i) => i)
  const [clothes, backdrop] = pick(outfitPairs)
  const feminine = person?.sex === 'w'
  const next = {
    face: pick(range('face')),
    skin: pick(range('skin')),
    eyes: pick(range('eyes')),
    hair: pick(
      feminine
        ? [0, 1, 2, 3, 4, 4, 5, 6, 8, 8, 9, 10, 11]
        : [0, 0, 1, 1, 2, 3, 4, 5, 6, 6, 7, 8, 9, 10, 11, 11],
    ),
    tone: pick(range('tone')),
    brow: pick(range('brow')),
    glasses: pick([0, 0, 0, 0, 1, 2]),
    beard: feminine ? 0 : pick([0, 0, 0, 0, 3]),
    clothes,
    backdrop,
  }
  for (const [key, choices] of Object.entries({
    gaze: [0, 0, 1, 2],
    marks: [0, 0, 0, 0, 1, 2, 3],
    smile: [0, 0, 1, 2],
    jewels: feminine ? [0, 1, 2, 3] : [0, 0, 0, 1],
    collar: [0, 1, 1, 2, 3],
  })) {
    const n = pick(choices)
    if (n) next[key] = n
  }
  if (feminine) {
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
// Carefully paired palettes; all presets can be edited with the same controls.
const looks = [
  [
    'Классика',
    'Classic',
    [0, 2, 1, 8, 1, 0, 1, 2, 1, 1, 0, 1, 3],
    [2, 2, 1, 11, 1, 0, 1, 2, 1, 0, 3, 0],
  ],
  [
    'Модерн',
    'Modern',
    [2, 1, 2, 3, 0, 0, 1, 7, 2, 2, 0, 2, 4],
    [0, 1, 3, 8, 0, 0, 1, 7, 2, 0, 0, 2],
  ],
  [
    'Солнце',
    'Sunlight',
    [1, 3, 1, 10, 7, 0, 0, 5, 3, 2, 0, 1, 2],
    [1, 4, 1, 10, 0, 0, 0, 5, 3, 1, 3, 1],
  ],
  [
    'Жемчуг',
    'Pearl',
    [3, 0, 3, 5, 6, 0, 5, 6, 2, 3, 0, 0, 1],
    [3, 1, 3, 1, 5, 1, 5, 6, 1, 0, 3, 0],
  ],
  [
    'Кино',
    'Cinema',
    [0, 5, 0, 11, 0, 0, 4, 4, 1, 3, 0, 2, 3],
    [2, 6, 0, 6, 0, 0, 4, 4, 2, 1, 3, 2],
  ],
  [
    'Мёд',
    'Honey',
    [1, 1, 2, 9, 3, 1, 6, 2, 2, 1, 0, 1, 1],
    [0, 2, 2, 2, 3, 1, 6, 2, 2, 0, 0, 1],
  ],
  [
    'Шёлк',
    'Silk',
    [2, 2, 3, 4, 4, 0, 0, 3, 3, 2, 0, 0, 3],
    [0, 3, 1, 9, 1, 0, 0, 3, 3, 0, 0, 0],
  ],
  [
    'Графит',
    'Graphite',
    [0, 4, 1, 0, 0, 0, 1, 0, 2, 1, 0, 2, 2],
    [1, 3, 1, 7, 0, 2, 1, 0, 2, 0, 3, 2],
  ],
]
export function portraitLooks(sex) {
  return looks.map((look, i) => buildLook(sex, look, i))
}
function buildLook(sex, [ru, en, female, male], i) {
  const [
    face,
    skin,
    eyes,
    hair,
    tone,
    glasses,
    clothes,
    backdrop,
    collar,
    jewels,
    beard,
    smile,
    lips,
  ] = sex === 'w' ? female : male
  return {
    ru,
    en,
    recipe: avatarRecipe(
      {
        face,
        skin,
        eyes,
        hair,
        tone,
        glasses,
        clothes,
        backdrop,
        collar,
        jewels,
        beard,
        smile,
        lips: lips || 0,
        brow: i % 3,
        gaze: [0, 2, 1, 0, 2, 1, 0, 2][i],
        marks: [0, 2, 0, 0, 3, 1, 0, 0][i],
      },
      sex,
    ),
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
const heads = [
  {
    path: 'M66 86C66 62 80 50 100 50C120 50 134 62 134 86L131 112C129 135 113 149 100 151C87 149 71 135 69 112Z',
    ears: 67,
    scale: 1,
    hairFit: 1,
    cap: 'M66 86C66 62 80 50 100 50C120 50 134 62 134 86',
    beard:
      'M69.5 98C72 98 72 104 73 110C75 118 79 120 86 122C89 123 90 129 94 131Q100 134 106 131C110 129 111 123 114 122C121 120 125 118 127 110C128 104 128 98 130.5 98L130 112C128 134 112 148 100 150C88 148 72 134 70 112Z',
  },
  {
    path: 'M65 86C65 63 80 51 100 51C120 51 135 63 135 86L139 107C140 127 125 142 100 144C75 142 60 127 61 107Z',
    ears: 64,
    scale: 1.07,
    hairFit: 1.055,
    cap: 'M65 86C65 63 80 51 100 51C120 51 135 63 135 86',
    beard:
      'M65 98C69 98 69 105 71 110C74 116 79 117 86 120C89 121 90 127 94 129Q100 132 106 129C110 127 111 121 114 120C121 117 126 116 129 110C131 105 131 98 135 98L138 108C139 126 124 141 100 143C76 141 61 126 62 108Z',
  },
  {
    path: 'M65 85Q65 62 80 54Q100 44 120 54Q135 62 135 85L133 111Q133 126 130 134L118 145Q111 150 100 150Q89 150 82 145L70 134Q67 126 67 111Z',
    ears: 66,
    scale: 1.01,
    hairFit: 1.025,
    cap: 'M65 85Q65 62 80 54Q100 44 120 54Q135 62 135 85',
    beard:
      'M68 97C71 97 71 105 73 111C75 118 80 121 86 123C90 124 90 130 94 132Q100 134 106 132C110 130 110 124 114 123C120 121 125 118 127 111C129 105 129 97 132 97L132 111Q132 126 129 133L117 144Q110 149 100 149Q90 149 83 144L71 133Q68 126 68 111Z',
  },
  {
    path: 'M67 84C67 59 81 47 100 47C119 47 133 59 133 84L131 109C130 129 124 142 112 151Q100 159 88 151C76 142 70 129 69 109Z',
    ears: 69,
    scale: 0.98,
    hairFit: 0.98,
    cap: 'M67 84C67 59 81 47 100 47C119 47 133 59 133 84',
    beard:
      'M70 97C73 97 73 104 74 111C76 118 80 122 86 124C90 125 91 131 94 133Q100 135 106 133C109 131 110 125 114 124C120 122 124 118 126 111C127 104 127 97 130 97L130 109C129 129 123 142 111 150Q100 157 89 150C77 142 71 129 70 109Z',
  },
]
// Independently drawn jawlines, rather than a scaled copy of the other style.
const feminineHeads = [
  {
    path: 'M66 85C66 62 81 49 100 49C119 49 134 62 134 85C134 103 131 115 126 125C120 137 108 148 100 149C92 148 80 137 74 125C69 115 66 103 66 85Z',
    ears: 68,
    scale: 1,
    offset: 0,
    hairFit: 1,
    cap: 'M66 85C66 62 81 49 100 49C119 49 134 62 134 85',
  },
  {
    path: 'M64 87C64 63 81 50 100 50C119 50 136 63 136 87C140 105 136 120 127 129C119 138 110 142 100 143C90 142 81 138 73 129C64 120 60 105 64 87Z',
    ears: 65,
    scale: 1.07,
    offset: -2,
    hairFit: 1.05,
    cap: 'M64 87C64 63 81 50 100 50C119 50 136 63 136 87',
  },
  {
    path: 'M63 84C64 61 80 47 100 47C120 47 136 61 137 84C138 102 132 115 124 126C116 137 109 147 100 151C91 147 84 137 76 126C68 115 62 102 63 84Z',
    ears: 66,
    scale: 1.04,
    offset: 0,
    hairFit: 1.035,
    cap: 'M63 84C64 61 80 47 100 47C120 47 136 61 137 84',
  },
  {
    path: 'M67 84C67 61 81 48 100 48C119 48 133 61 133 84C133 103 131 119 125 131C120 141 109 152 100 154C91 152 80 141 75 131C69 119 67 103 67 84Z',
    ears: 68,
    scale: 0.975,
    offset: 1,
    hairFit: 0.985,
    cap: 'M67 84C67 61 81 48 100 48C119 48 133 61 133 84',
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
  'M61 106C47 83 52 54 74 42C87 35 99 37 108 41C131 37 152 58 142 101L135 113Q131 83 110 64C99 79 75 70 68 96L68 108Z',
  'M62 99C54 70 62 40 99 40C132 40 146 67 136 101L130 83L124 87L121 72L119 86L100 87L96 71L95 87L75 86L73 76L69 96Z',
  'M62 103Q45 101 49 87Q36 78 46 65Q39 50 56 48Q55 31 73 34Q82 20 97 31Q110 19 123 31Q143 27 144 47Q162 48 155 66Q166 77 153 89Q156 103 137 105L131 86Q123 84 124 72Q115 78 109 68Q97 78 88 69Q80 82 73 77Q76 86 66 90Z',
  'M65 101C61 74 52 66 67 53C64 40 79 41 86 38C114 24 147 47 140 74L135 101L130 80L121 64Q112 60 100 65Q90 60 78 65L70 79Z',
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
  'M58 66Q45 85 51 115Q39 124 45 147L62 161L136 163Q158 151 148 127Q160 113 141 69Z',
  'M59 70L52 133Q57 142 90 140L124 143L149 135L140 73Z',
  'M51 70Q32 92 44 106Q33 129 51 136Q45 159 72 158L126 158Q154 163 151 141Q170 130 155 106Q171 92 142 62Z',
  'M86 48Q68 38 83 26Q103 10 119 32L115 54Z',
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
  'M64 78Q65 54 99 44M75 66Q103 60 106 48M115 48Q136 57 136 78M61 94Q52 72 65 57',
  'M68 78Q70 55 88 49M82 80Q80 54 97 48M109 51Q116 62 115 79M116 49Q131 60 132 81',
  'M55 69Q51 56 66 56M67 47Q72 39 82 43M88 46Q92 34 104 39M111 41Q122 33 130 44M139 55Q150 60 144 70M79 60Q86 50 96 56M110 57Q119 51 126 60',
  'M67 69Q78 45 102 41M79 59Q96 44 116 43M100 58Q119 51 129 55M127 60Q135 64 135 76',
]
const brows = [
  'M75 95Q83 90 91 94M109 94Q117 90 125 95',
  'M75 95Q83 93 92 94M108 94Q117 93 125 95',
  'M75 96Q83 86 92 93M108 93Q117 86 125 96',
]
const glassesFront = [
  '',
  '<circle cx="84" cy="104" r="11"/><circle cx="116" cy="104" r="11"/><path d="M95 103Q100 100 105 103"/>',
  '<rect x="71" y="96" width="26" height="17" rx="4"/><rect x="103" y="96" width="26" height="17" rx="4"/><path d="M97 102H103"/>',
]
function suit(a, cloth, skin) {
  const light = tint(cloth, 22),
    dark = tint(cloth, -26)
  const top =
    '<path fill="' +
    cloth +
    '" d="M12 214Q18 177 44 168L76 156L124 156L156 168Q182 177 188 214Z"/>'
  switch (a.collar) {
    case 1:
      return (
        top +
        `<path fill="${skin}" d="M76 156L86 153H114L124 156L100 200Z"/><path fill="#f3ede6" d="M77 156L100 178L123 156L112 200H88Z"/><path fill="${light}" d="M74 151L97 201L63 178L72 173L58 170ZM126 151L103 201L137 178L128 173L142 170Z"/><path fill="${dark}" d="M74 151L99 201H96ZM126 151L101 201H104Z"/>`
      )
    case 2:
      return (
        top +
        `<path fill="${dark}" d="M78 144Q100 154 122 144L126 167Q100 177 74 167Z"/><path fill="${cloth}" d="M78 146Q100 156 122 146L124 161Q99 171 76 161Z"/><path stroke="${light}" fill="none" d="M79 159Q100 166 121 159"/>`
      )
    case 3:
      return (
        top +
        `<path fill="${skin}" d="M73 156L86 154H114L127 156L100 191Z"/><path fill="${dark}" d="M72 154L100 191L84 179L66 184ZM128 154L100 191L116 179L134 184Z"/><path fill="${light}" d="M80 149L100 191L83 175L67 181L70 158ZM120 149L100 191L117 175L133 181L130 158Z"/>`
      )
    default:
      return (
        top +
        `<path fill="${dark}" d="M72 157Q100 190 128 157L133 160Q100 201 67 160Z"/>`
      )
  }
}
function jewelry(a, ears) {
  if (!a.jewels) return ''
  return [ears - 2, 202 - ears]
    .map(
      (x) => `<g transform="translate(${x} 114)">
 <circle r="2.8" fill="#be9152"/><circle r="1.85" fill="#fff5ce"/>
 ${a.jewels === 2 ? '<ellipse cy="8" rx="4" ry="8" stroke="#f4cb82" stroke-width="1.9" fill="none"/>' : a.jewels === 3 ? '<path stroke="#eac080" stroke-width="1.4" d="M0 0v10"/><path fill="#fff7ed" d="M0 7Q-8 19 0 19Q8 19 0 7"/><path fill="#ccab81" d="M0 7Q8 19 0 19Q4 17 0 7"/>' : ''}
 </g>`,
    )
    .join('')
}
function eyePair(a, iris, ink, feminine) {
  const lift = [0, 0, -2.5][a.gaze || 0],
    y = [97, 94, 97][a.gaze || 0],
    low = [110, 112, 109][a.gaze || 0]
  return ['', 'translate(200 0) scale(-1 1)']
    .map(
      (t) => `<g transform="${t}">
 <path d="M75 ${104 + lift}Q84 ${y} 92 104Q84 ${low} 75 ${104 + lift}" fill="#f9f2ee"/>
 <circle cx="84" cy="103.45" r="3.55" fill="${iris}"/><circle cx="84" cy="103.45" r="1.85" fill="#211e21"/>
 <path d="M${feminine ? 72 : 75} ${(feminine ? 102 : 104) + lift}L76 ${103 + lift}Q84 ${y - 1} 92 104Q84 ${y + (feminine ? 2 : 1)} 76 ${105 + lift}Z" fill="${ink}"/>
 <circle cx="82.8" cy="102.3" r=".95" fill="#fff"/><path d="M76 ${100 + lift}Q84 ${y - 4} 91 100" fill="none" stroke="${ink}" opacity=".28" stroke-width=".85"/>
 </g>`,
    )
    .join('')
}
function complexion(a, ink) {
  if (a.marks === 1)
    return [
      [73, 112],
      [78, 115],
      [80, 111],
      [84, 114],
      [88, 111],
      [92, 113],
      [96, 110],
      [104, 111],
      [110, 112],
      [114, 114],
      [118, 111],
      [121, 116],
      [126, 112],
    ]
      .map(
        ([x, y]) =>
          `<circle cx="${x}" cy="${y}" r="1.05" fill="${ink}" opacity=".59"/>`,
      )
      .join('')
  if (a.marks)
    return `<circle cx="${a.marks === 2 ? 112 : 78}" cy="${a.marks === 2 ? 125 : 114}" r="1.35" fill="#412c24"/>`
  return ''
}
export function avatarArt(value, label, sex, instance = 'sample') {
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
  const ref = 'yc' + String(instance).replace(/[^a-z0-9]/gi, '')
  const paint = (key) => 'url(#' + ref + key + ')'
  const colorWash = (key, hex, hi, lo) =>
    `<radialGradient id="${ref + key}" cx=".34" cy=".24" r=".8"><stop stop-color="${tint(hex, hi)}"/><stop offset=".62" stop-color="${hex}"/><stop offset="1" stop-color="${tint(hex, lo)}"/></radialGradient>`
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
  const expression = a.smile || 0
  const lip = a.lips
    ? lipField.options[a.lips].color
    : a.skin > 4
      ? '#743e38'
      : tint(skin, -55)
  const mouth = feminine
    ? `<path d="M89 ${expression === 1 ? 124 : 127} Q96 123 100 125Q104 123 111 ${expression ? 124 : 127} Q100 ${expression === 1 ? 141 : 137} 89 ${expression === 1 ? 124 : 127}Z" fill="${lip}"/>
    <path d="M89 ${expression === 1 ? 124 : 127} Q100 130 111 ${expression ? 124 : 127}" stroke="#51272b" stroke-width=".9" fill="none" opacity=".8"/><path d="M97 130h6" stroke="#ffeddf" opacity=".48" stroke-linecap="round"/>`
    : `<path d="M90 ${expression === 1 ? 124 : 127}Q100 ${expression === 1 ? 134 : 130} 110 ${expression ? 124 : 127}" fill="none" stroke="${feature}" stroke-width="1.85" stroke-linecap="round"/><path stroke="${feature}" opacity=".38" stroke-width="1.2" d="M96 131Q100 132 104 131"/>`
  const fitHair = `translate(100 0) scale(${head.hairFit} 1) translate(-100 0)`
  const mouthY = [0, -2, 0, 1][a.face]
  const earFit = feminine ? [6, 6, 6.2, 5.8] : [6.8, 6.6, 6.6, 6.1]
  const hairTop =
    a.hair === 6
      ? `<path class="avatar-hair-crop" fill="${tint(hair, 5)}" opacity=".8" d="${head.cap}Q127 74 116 70Q100 66 84 70Q73 74 ${head.ears} 86Z"/>
       <path d="M75 69Q85 56 100 56Q116 56 125 69" stroke="${tint(hair, 33)}" opacity=".4" stroke-width="1.2" stroke-linecap="round" fill="none"/>`
      : a.hair === 7
        ? ''
        : `<g transform="${fitHair}"><path fill="${paint('hair')}" d="${hairFront[a.hair]}"/><path d="${hairLines[a.hair]}" stroke="${tint(hair, 33)}" stroke-width="1.7" stroke-linecap="round" fill="none" opacity=".74"/></g>`
  // Beard shapes share the jaw's silhouette and leave the lips unobstructed.
  const beard =
    !feminine && [3, 4].includes(a.beard)
      ? `<path class="avatar-beard" d="${head.beard}" fill="${tint(hair, -4)}" opacity="${a.beard === 4 ? 0.36 : 0.96}"/>`
      : ''
  const back =
    !feminine && [8, 9, 10, 11].includes(a.hair) ? '' : hairBack[a.hair]
  const frontLocks =
    feminine && [4, 8].includes(a.hair)
      ? `<path fill="${hair}" d="M62 88Q58 115 52 130T57 165Q53 146 62 138T62 88M136 89Q144 120 148 129T144 166Q147 145 138 137T136 89"/>`
      : ''
  return `<svg role="img" aria-label="${aria}" class="avatar avatar-drawn" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>${colorWash('skin', skin, 17, -20)}${colorWash('hair', hair, 21, -24)}${colorWash('bg', background, 34, -18)}</defs>
  <path fill="${paint('bg')}" d="M0 0h200v200H0z"/>
  <circle cx="100" cy="99" r="83" fill="none" stroke="#fff9ee" opacity=".55" stroke-width=".95"/>
  <circle cx="100" cy="99" r="76" fill="#fff9ec" opacity=".19"/>
  <g transform="translate(100 98) scale(1.13 1.08) translate(-100 -98)">
  <path fill="${tint(hair, -11)}" d="${back}" transform="${fitHair}"/>
  ${a.collar ? '' : suit(a, cloth, skin)}
  <path fill="${skin}" d="${neck}"/>
  <path fill="${shadow}" opacity=".55" d="${neckShadow}"/>
  ${a.collar ? suit(a, cloth, skin) : ''}
  <ellipse cx="${head.ears}" cy="106" rx="${earFit[a.face]}" ry="${feminine ? 9.8 : 10.6}" fill="${skin}"/>
  <ellipse cx="${200 - head.ears}" cy="106" rx="${earFit[a.face]}" ry="${feminine ? 9.8 : 10.6}" fill="${shadow}"/>
  <ellipse cx="${head.ears - 2}" cy="107" rx="2.1" ry="5.1" fill="${shadow}" opacity=".65"/>
  <path class="avatar-head" fill="${paint('skin')}" d="${head.path}"/>
  <path d="M119 78Q130 96 124 119Q119 135 108 141Q123 122 119 78Z" fill="${shadow}" opacity=".28"/>
  <path d="M74 104Q77 119 86 130" stroke="${tint(skin, 14)}" opacity=".42" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  ${feminine ? '<path fill="#cf6755" opacity=".2" d="M70 110Q77 106 90 113Q81 123 70 110M130 110Q123 106 110 113Q119 123 130 110"/>' : ''}
  ${hairTop}
  ${frontLocks}
  ${jewelry(a, head.ears)}
  ${complexion(a, feature)}
  <g transform="${middle}">
    <path d="${brows[a.brow]}" stroke="${browColor}" stroke-width="${(feminine ? [1.75, 2.2, 2.9] : [2.2, 2.7, 3.8])[a.brow]}" fill="none" stroke-linecap="round"/>
    ${eyePair(a, iris, tint(ink, -46), feminine)}
  </g>
  <g transform="translate(0 ${mouthY})"><path d="${feminine ? 'M99.5 104L98 113Q98 115.5 102.5 114.5' : 'M99 103L97 114Q98 117 103 115'}" fill="none" stroke="${feature}" stroke-width="${feminine ? '1.25' : '1.6'}" stroke-linecap="round"/>
  ${mouth}</g>
  ${beard}
  ${!feminine && a.beard >= 3 ? `<path fill="${tint(hair, -4)}" opacity="${a.beard === 4 ? 0.36 : 0.9}" transform="translate(0 ${mouthY})" d="M86 126Q90 119 99 120L100 122L101 120Q110 119 114 126Q100 121 86 126"/>` : ''}
  ${a.glasses ? `<g transform="${middle}" stroke-linecap="round" stroke-linejoin="round"><path d="${a.glasses === 1 ? 'M66 99L73 102M127 102L134 99' : 'M66 99L71 101M129 101L134 99'}" stroke="#424044" stroke-width="1.6"/><g fill="none" stroke="#29282b" stroke-width="2.15">${glassesFront[a.glasses]}</g><g fill="none" stroke="#868387" opacity=".40" stroke-width="1.0" transform="translate(0 -.65)">${glassesFront[a.glasses]}</g></g>` : ''}
  </g></svg>`
}
