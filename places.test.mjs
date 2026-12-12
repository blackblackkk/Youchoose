import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  citySuggestions,
  countrySuggestions,
  countryCode,
  indexCities,
  placeMatches,
} from './dist/places.js'
import { searchAds } from './dist/core.js'
assert.equal(countrySuggestions('Рос')[0].value, 'Россия')
assert.equal(countrySuggestions('Россия', 'en')[0].value, 'Russia')
assert.equal(countryCode('РФ'), 'RU')
assert.equal(countryCode('UAE'), 'AE')
assert.equal(countryCode('Эмираты'), 'AE')
assert.equal(countryCode('Великобритания'), 'GB')
assert.equal(countryCode('США'), 'US')
assert.equal(countryCode('Белоруссия'), 'BY')
assert(
  placeMatches(
    { city: 'Тестовый город', country: 'Неизвестная страна' },
    { city: 'тест', country: 'неизвест' },
  ),
)
await indexCities(gunzipSync(readFileSync('dist/cities.txt.gz')).toString())
for (const [query, country, expected] of [
  ['Мос', '', 'Москва'],
  ['спб', '', 'Санкт-Петербург'],
  ['Питер', 'РФ', 'Санкт-Петербург'],
  ['санкт п', 'Russia', 'Санкт-Петербург'],
  ['Соч', 'Россия', 'Сочи'],
  ['Благовещ', 'Россия', 'Благовещенск'],
  ['Dubai', 'ОАЭ', 'Дубай'],
  ['Ми', 'Беларусь', 'Минск'],
  ['Белг', 'Сербия', 'Белград'],
  ['алм', 'Казахстан', 'Алматы'],
  ['Таш', 'Узбекистан', 'Ташкент'],
  ['Бат', 'Грузия', 'Батуми'],
  ['London', 'Канада', 'Лондон'],
  ['Пху', 'Таиланд', 'Пхукет'],
])
  assert.equal(citySuggestions(query, country)[0]?.value, expected)
assert.equal(citySuggestions('Дубай', 'GB').length, 0)
assert.equal(citySuggestions('москва', 'Россия', 'en')[0].value, 'Moscow')
assert(citySuggestions('Лондон', '').some((p) => p.cc === 'CA'))
assert(citySuggestions('Лондон', '').some((p) => p.cc === 'GB'))
assert(!citySuggestions('Лондон', 'GB').some((p) => p.cc === 'CA'))
assert.equal(
  searchAds(
    [
      {
        country: 'Россия',
        city: 'Петербург',
        author: { age: 20 },
        goals: [],
        owner: 'other',
      },
    ],
    'me',
    '',
    { country: 'Russia', city: 'Saint Petersburg' },
  ).length,
  1,
)
assert(
  placeMatches(
    { city: 'Dubai', country: 'UAE' },
    { city: 'Дубай', country: 'ОАЭ' },
  ),
)
assert(
  !placeMatches(
    { city: 'London', country: 'Canada' },
    { city: 'Лондон', country: 'Великобритания' },
  ),
)
console.log(
  'Place suggestions, country constraints, aliases and bilingual filters passed',
)
