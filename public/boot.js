// Runs before first paint: applies the saved UI preferences (theme + text size) so there is no flash.
// Only non-sensitive display preferences are read here (localStorage 'brankas:prefs').
;(function () {
  try {
    var p = JSON.parse(localStorage.getItem('brankas:prefs') || '{}')
    var dark = p.theme === 'dark' || ((!p.theme || p.theme === 'auto') && window.matchMedia('(prefers-color-scheme: dark)').matches)
    var el = document.documentElement
    if (dark) el.classList.add('dark')
    el.style.fontSize = ({ s: 14, m: 16, l: 18, xl: 20 }[p.textSize] || 16) + 'px'
    el.style.backgroundColor = dark ? '#08071A' : '#F3F2FF'
  } catch (e) {}
})()
