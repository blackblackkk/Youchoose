import {
  countryCode,
  countrySuggestions,
  citySuggestions,
  loadCities,
} from './places.js'

// One open list per document, including forms mounted inside a modal dialog.
export function setupPlaces(getLanguage) {
  let current, list, items, selected, original
  const isPlace = (el) => el.matches?.('.place-fields input[role=combobox]')
  function hide() {
    if (!current) return
    current.setAttribute('aria-expanded', 'false')
    current.removeAttribute('aria-activedescendant')
    list.hidden = true
    list.replaceChildren()
    current = null
  }
  function show(input) {
    if (input !== document.activeElement || !input.isConnected) return
    if (current !== input) {
      hide()
      current = input
      list = document.getElementById(input.getAttribute('aria-controls'))
      original = input.value
    }
    selected = -1
    current.removeAttribute('aria-activedescendant')
    const country = input.form.elements.country.value
    items =
      input.name === 'country'
        ? countrySuggestions(input.value, getLanguage())
        : citySuggestions(input.value, country, getLanguage())
    list.replaceChildren()
    for (const [index, item] of items.entries()) {
      const option = document.createElement('div')
      option.id = list.id + '-' + index
      option.dataset.index = index
      option.setAttribute('role', 'option')
      option.setAttribute('aria-selected', 'false')
      const label = document.createElement('span')
      label.textContent = item.value
      const extra = document.createElement('small')
      extra.textContent = item.country || item.cc
      option.append(label, extra)
      list.append(option)
    }
    current.setAttribute('aria-expanded', String(!!items.length))
    list.hidden = !items.length
    list.scrollTop = 0
    if (items.length)
      requestAnimationFrame(() => {
        if (current !== input || list.hidden) return
        const dialog = input.closest('dialog')
        const viewport = window.visualViewport
        const bottom = Math.min(
          dialog?.getBoundingClientRect().bottom ?? Infinity,
          viewport ? viewport.offsetTop + viewport.height : innerHeight,
        )
        const space = bottom - list.getBoundingClientRect().top
        if (space < 114) {
          const delta = Math.min(
            145 - space,
            input.getBoundingClientRect().top -
              (dialog?.getBoundingClientRect().top || 0) -
              24,
          )
          if (delta > 0)
            (dialog || document.scrollingElement).scrollTop += delta
        }
      })
  }
  function clearStaleCity(input) {
    if (input.name !== 'country' || !original || !input.value) return
    const code = countryCode(input.value)
    if (code && code !== countryCode(original))
      input.form.elements.city.value = ''
  }
  function choose(index) {
    const item = items[index],
      input = current
    if (!input || !item) return
    input.value = item.value
    if (item.country) input.form.elements.country.value = item.country
    else clearStaleCity(input)
    hide()
    input.blur()
  }
  document.addEventListener('focusin', (event) => {
    const input = event.target
    if (!isPlace(input)) return
    show(input)
    loadCities().then(() => {
      if (input === current && selected === -1 && input.name === 'city')
        show(input)
    })
  })
  document.addEventListener('input', (event) => {
    if (isPlace(event.target) && !event.isComposing) show(event.target)
  })
  document.addEventListener('focusout', (event) => {
    if (event.target === current) {
      clearStaleCity(current)
      hide()
    }
  })
  document.addEventListener('mousedown', (event) => {
    if (current && list.contains(event.target)) event.preventDefault()
  })
  document.addEventListener('click', (event) => {
    const option = event.target.closest('.place-options [role=option]')
    if (current && option && list.contains(option))
      choose(+option.dataset.index)
  })
  document.addEventListener('keydown', (event) => {
    if (!current || event.target !== current || event.isComposing) return
    const { key } = event
    if (key === 'Escape' && !list.hidden) {
      event.preventDefault()
      hide()
    } else if (key === 'Enter' && selected >= 0) {
      event.preventDefault()
      choose(selected)
    } else if (items.length && (key === 'ArrowDown' || key === 'ArrowUp')) {
      event.preventDefault()
      selected =
        key === 'ArrowDown'
          ? (selected + 1) % items.length
          : selected <= 0
            ? items.length - 1
            : selected - 1
      for (const [index, el] of [...list.children].entries())
        el.setAttribute('aria-selected', String(index === selected))
      const option = list.children[selected]
      current.setAttribute('aria-activedescendant', option.id)
      option.scrollIntoView({ block: 'nearest' })
    }
  })
}
