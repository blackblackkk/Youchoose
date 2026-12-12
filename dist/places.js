// Names are localized at display time. Keep accepting historic and free-text values.
const codes = (
  'RU BY KZ UA AE TR GE AM UZ RS TH EE LV LT AZ US GB DE FR ES IT ' +
  'AD AF AG AI AL AO AQ AR AS AT AU AW AX BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BZ ' +
  'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DJ DK DM DO DZ EC EG EH ER ET FI FJ FK FM FO ' +
  'GA GD GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS JE JM JO JP ' +
  'KE KG KH KI KM KN KP KR KW KY LA LB LC LI LK LR LS LU LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ ' +
  'NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RW ' +
  'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TJ TK TL TM TN TO TT TV TW TZ ' +
  'UG UM UY VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'
).split(' ')
const countryAlso = {
  RU: ['РФ', 'Российская Федерация', 'Russian Federation', 'RUS'],
  BY: ['Белоруссия'],
  UA: ['Украина'],
  KZ: ['Казахстан'],
  AE: ['ОАЭ', 'UAE', 'Эмираты', 'Объединённые Арабские Эмираты'],
  US: [
    'США',
    'USA',
    'Америка',
    'Соединенные Штаты Америки',
    'United States of America',
  ],
  GB: [
    'UK',
    'Англия',
    'Великобритания',
    'Британия',
    'England',
    'Great Britain',
  ],
  TR: ['Турция', 'Turkey', 'Türkiye'],
  TH: ['Тайланд', 'Таиланд'],
  CZ: ['Czech Republic'],
  KR: ['Южная Корея', 'Республика Корея'],
  MD: ['Молдавия'],
  CN: ['КНР'],
  NL: ['Голландия'],
}
const cityAlso = {
  'RU Saint Petersburg': [
    'СПб',
    'Питер',
    'Петербург',
    'Санкт Петербург',
    'St Petersburg',
    'Spb',
    'Sankt Peterburg',
  ],
  'RU Moscow': ['Мск', 'Moskva', 'Msk'],
  'RU Yekaterinburg': ['Екб', 'Ekaterinburg'],
  'RU Novosibirsk': ['Нск'],
  'RU Nizhniy Novgorod': ['Нижний', 'Нижний Новгород', 'Nizhny Novgorod'],
  'RU Rostov-on-Don': ['Ростов на Дону'],
  'KZ Almaty': ['Алма-Ата'],
  'KZ Astana': ['Нур-Султан'],
  'AE Dubai': ['Дубаи'],
  'US New York City': ['Нью Йорк', 'NYC', 'New York'],
  'EE Tallinn': ['Таллинн'],
  'TR Istanbul': ['Истамбул'],
  'TR Antalya': ['Анталия'],
  'UA Kyiv': ['Київ', 'Kiev'],
  'UA Odesa': ['Одеса', 'Odessa'],
  'DE Köln': ['Cologne'],
}
const fold = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '')
const display = (lang) => new Intl.DisplayNames([lang], { type: 'region' })
const ru = display('ru'),
  en = display('en')
const countries = new Map(),
  countryLookup = new Map()
for (const cc of codes) {
  const row = {
    cc,
    ru: { AE: 'ОАЭ', US: 'США' }[cc] || ru.of(cc),
    en: en.of(cc),
  }
  row.keys = [row.ru, row.en, ru.of(cc), cc, ...(countryAlso[cc] || [])].map(
    fold,
  )
  countries.set(cc, row)
  for (const key of row.keys) countryLookup.set(key, cc)
}
export const countryCode = (name) => countryLookup.get(fold(name))
export function countrySuggestions(text, lang = 'ru') {
  const query = fold(text)
  const list = []
  for (const row of countries.values()) {
    const rank = !query
      ? 0
      : row.keys.includes(query)
        ? 0
        : row.keys.some((k) => k.startsWith(query))
          ? 1
          : row.keys.some((k) => k.includes(query))
            ? 2
            : 3
    if (rank < 3) list.push({ value: row[lang], cc: row.cc, rank })
    if (!query && list.length === 8) break
  }
  return list.sort((a, b) => a.rank - b.rank).slice(0, 8)
}

const cities = [],
  byCountry = new Map(),
  byName = new Map()
let loading
export async function indexCities(text) {
  if (cities.length) return
  // Let the mobile keyboard and list respond while indexing a cold download.
  let next = performance.now() + 10
  for (const line of text.split('\n')) {
    if (cities.length % 256 === 0 && performance.now() > next) {
      await new Promise((resolve) => setTimeout(resolve, 0))
      next = performance.now() + 10
    }
    const [cc, en, ru = en] = line.split('\t')
    if (!countries.has(cc) || !en) continue
    const keys = [
      ...new Set([en, ru, ...(cityAlso[cc + ' ' + en] || [])].map(fold)),
    ]
    const row = { cc, en, ru, keys }
    cities.push(row)
    if (!byCountry.has(cc)) byCountry.set(cc, [])
    byCountry.get(cc).push(row)
    for (const key of keys) {
      if (!byName.has(key)) byName.set(key, [])
      byName.get(key).push(row)
    }
  }
}
export function loadCities() {
  if (!loading)
    loading = fetch('/cities.txt')
      .then((r) => {
        if (!r.ok) throw Error('City data unavailable')
        return r.text()
      })
      .then(indexCities)
      .catch(() => {
        loading = null
      })
  return loading
}
export function citySuggestions(text, country, lang = 'ru') {
  const q = fold(text),
    cc = countryCode(country)
  const list = cc ? byCountry.get(cc) || [] : cities
  const hits = [],
    seen = new Set()
  function push(row) {
    const key = row.cc + row[lang]
    if (seen.has(key)) return
    seen.add(key)
    hits.push({
      value: row[lang],
      country: countries.get(row.cc)[lang],
      cc: row.cc,
    })
  }
  for (const row of byName.get(q) || []) if (!cc || cc === row.cc) push(row)
  for (const row of list) {
    if (hits.length >= 8) break
    if (!q || row.keys.some((k) => k.startsWith(q))) push(row)
  }
  return hits.slice(0, 8)
}
export function placeMatches(ad, filter) {
  const cc = countryCode(ad.country)
  if (filter.country) {
    const wanted = countryCode(filter.country)
    if (
      wanted && cc
        ? wanted !== cc
        : !fold(ad.country).includes(fold(filter.country))
    )
      return false
  }
  if (!filter.city) return true
  const city = fold(ad.city),
    q = fold(filter.city)
  if (city.includes(q)) return true
  return !!byName
    .get(city)
    ?.some(
      (row) => (!cc || row.cc === cc) && row.keys.some((k) => k.includes(q)),
    )
}
