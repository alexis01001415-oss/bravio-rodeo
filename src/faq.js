import './shared.js'
const questions = document.querySelectorAll('.answers details')
function onHash() {
  const q = document.getElementById(location.hash.slice(1))
  if (q?.matches('details')) {
    questions.forEach((el) => (el.open = el === q))
    q.scrollIntoView({ block: 'center' })
  }
}
onHash()
window.addEventListener('hashchange', onHash)
