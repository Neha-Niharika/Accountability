// A dropdown in the app's own style. Use it like <select>, with <option>s
// inside. `onChange` gets { target: { name, value } }, as a <select> would give.
import { Children, useEffect, useRef, useState } from 'react'
import { CheckIcon, ChevronDownIcon } from './Icons'

const GAP = 6
const MAX_HEIGHT = 300

function toOptions(children) {
  return Children.toArray(children).map(({ props }) => ({
    value: String(props.value ?? props.children),
    label: props.children,
    disabled: Boolean(props.disabled),
  }))
}

function Select({ id, name, value, onChange, children, className = '', ...buttonProps }) {
  const all = toOptions(children)
  const options = all.filter((option) => !option.disabled)
  const chosen = options.findIndex((option) => option.value === String(value))
  const [place, setPlace] = useState(null) // where the open list goes, or null when closed
  const [active, setActive] = useState(0)
  const button = useRef(null)
  const list = useRef(null)
  const typed = useRef({ text: '', at: 0 })
  const open = place !== null

  // The list is fixed to the window, so no card or column can cut it off. It
  // opens upwards when there is more room above.
  function show() {
    const box = button.current.getBoundingClientRect()
    const below = window.innerHeight - box.bottom - GAP * 2
    const above = box.top - GAP * 2
    const down = below >= Math.min(MAX_HEIGHT, options.length * 44) || below >= above
    setActive(Math.max(0, chosen))
    setPlace({
      left: box.left,
      width: box.width,
      maxHeight: Math.min(MAX_HEIGHT, down ? below : above),
      ...(down ? { top: box.bottom + GAP } : { bottom: window.innerHeight - box.top + GAP }),
    })
  }

  const hide = () => setPlace(null)

  function choose(option) {
    hide()
    if (option.value !== String(value)) onChange({ target: { name, value: option.value } })
  }

  // Anything that would leave the list in the wrong place closes it.
  useEffect(() => {
    if (!open) return
    const close = (event) => {
      if (list.current?.contains(event.target) || button.current?.contains(event.target)) return
      setPlace(null)
    }
    document.addEventListener('pointerdown', close)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  // Typing letters jumps to the option that starts with them.
  function jumpTo(letter, now) {
    const text = (now - typed.current.at < 600 ? typed.current.text : '') + letter.toLowerCase()
    typed.current = { text, at: now }
    const found = options.findIndex((option) => String(option.label).toLowerCase().startsWith(text))
    if (found === -1) return
    if (open) setActive(found)
    else choose(options[found])
  }

  function handleKeyDown(event) {
    const { key } = event
    // Leave the browser's own shortcuts alone, such as Ctrl+R.
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (key === 'Tab') return hide()
    if (key.length === 1 && key !== ' ') return jumpTo(key, event.timeStamp)
    const step = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: options.length - 1 }[key]
    if (step === undefined && !['Enter', ' ', 'Escape'].includes(key)) return
    if (key === 'Escape' && !open) return
    event.preventDefault()
    if (key === 'Escape') hide()
    else if (!open) show()
    else if (step === undefined) choose(options[active])
    else setActive(Math.min(options.length - 1, Math.max(0, step)))
  }

  return (
    <>
      <button
        {...buttonProps}
        ref={button}
        id={id}
        type="button"
        role="combobox"
        className={`select-button ${className}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-option-${active}` : undefined}
        onClick={() => (open ? hide() : show())}
        onKeyDown={handleKeyDown}
        onBlur={hide}
      >
        <span>{all.find((option) => option.value === String(value))?.label ?? all[0]?.label}</span>
        <ChevronDownIcon />
      </button>
      {open && (
        <ul id={`${id}-list`} ref={list} role="listbox" className="select-list" style={place}>
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={index === chosen}
              className={index === active ? 'select-active' : undefined}
              // Keeps the focus on the button, so the keyboard still works.
              onPointerDown={(event) => event.preventDefault()}
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => active !== index && setActive(index)}
              onClick={() => choose(option)}
            >
              {option.label}
              {index === chosen && <CheckIcon size={18} />}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export default Select
