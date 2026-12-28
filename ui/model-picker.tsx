import * as React from 'react'
import { efforts, isAstra, normalizeEffort } from '../src/dot/core.js'
import { Icon } from './navigation'

const models = [
  'GPT-6.3 Astra', 'GPT-6.2 Astra', 'GPT-6.2 Sol', 'GPT-6.1 Terra', 'GPT-6.1 Sol',
  'GPT-6 Astra', 'GPT-6 Sol', 'GPT-6 Luna', 'GPT-5.6 Luna',
]
const levels = { Low: '低', Medium: '中', High: '高', XHigh: '超高', Max: '最大', Ultra: '极限', Persistent: '持续' }

export function requested({ model, effort, tier }) {
  return [model, effort && levels[normalizeEffort(effort)], tier].filter(Boolean).join(' · ')
}

export function ModelPicker({ draft, edit, busy }) {
  const root = React.useRef(null)
  const button = React.useRef(null)
  const [page, open] = React.useState('')
  const [custom, change] = React.useState('')
  const { model, tier, effort } = draft
  const fast = tier === 'Fast'
  const choices = isAstra(model) ? efforts : efforts.slice(0, -1)
  const index = choices.indexOf(effort)
  const label = levels[effort] || '默认'
  const toggle = () => open(page ? '' : 'level')
  React.useEffect(() => {
    if (busy) open('')
    const dialog = root.current.closest('dialog')
    function outside(event) {
      if (!root.current?.contains(event.target)) open('')
    }
    function shortcut(event) {
      if (event.ctrlKey && event.shiftKey && event.code === 'KeyM' && !busy) {
        event.preventDefault()
        toggle()
      } else if (event.key === 'Escape' && page) {
        event.preventDefault()
        open(page === 'level' ? '' : 'level')
        button.current.focus()
      }
    }
    dialog.addEventListener('pointerdown', outside)
    dialog.addEventListener('keydown', shortcut)
    return () => {
      dialog.removeEventListener('pointerdown', outside)
      dialog.removeEventListener('keydown', shortcut)
    }
  }, [page, busy])

  function select(next) {
    const memory = { ...draft.memory, [model]: effort }
    const level = memory[next] ?? (effort === 'Persistent' && !isAstra(next) ? 'Medium' : effort)
    edit({ model: next, effort: level, memory })
    open('level')
  }
  const tip = fast ? 'Fast 已开 · 点击恢复 Standard' : '开启 Fast · 可能消耗更多额度'
  return <div className="model-picker" ref={root}>
    <button ref={button} type="button" disabled={busy} className="model-trigger" aria-label="模型与推理"
      data-hint={page ? undefined : '选择推理强度  Ctrl+Shift+M'} aria-expanded={!!page} onClick={toggle}>
      {fast && <Icon name="bolt" size={16}/>}
      <strong>{model || (effort ? '默认模型' : '模型与推理')}</strong>
      {effort && <span>{label}</span>}
    </button>
    {page && !busy && <div className="model-popup" role="group" aria-label="选择模型与推理强度">
      {page === 'level' ? <>
        <button type="button" className="fast" aria-pressed={fast} aria-label="Fast" data-hint={tip}
          onClick={() => edit({ tier: fast ? 'Standard' : 'Fast' })}><Icon name="bolt" size={19}/></button>
        <strong className="level">{label}</strong>
        <button type="button" className="choose-model" aria-label="选择模型" onClick={() => open('models')}>
          <span>{model || '默认模型'}</span><Icon name="next" size={13}/>
        </button>
        <div className="range" style={{ '--progress': Math.max(index, 0) / (choices.length - 1) }}>
          <div className="steps">{choices.map(value => <i key={value}/>)}</div>
          <input type="range" min="0" max={choices.length - 1} step="1" value={Math.max(index, 0)}
            aria-label="推理强度" aria-valuetext={label}
            onClick={e => { if (index < 0) edit({ effort: choices[Number(e.currentTarget.value)] }) }}
            onChange={e => edit({ effort: choices[Number(e.target.value)] })} />
        </div>
        {effort && <button type="button" className="reset-level" title="恢复默认推理强度" aria-label="恢复默认推理强度"
          onClick={() => edit({ effort: '' })}>↺</button>}
      </> : page === 'models' ?
        <div className="model-list">
          {[...models, ...(model && !models.includes(model) ? [model] : []), ''].map(value =>
            <button type="button" key={value} aria-pressed={model === value} onClick={() => select(value)}>
              <span>{value || '默认模型'}</span>{value === model && <Icon name="check" size={18}/>}
            </button>)}
          <button type="button" onClick={() => { change(''); open('custom') }}>自定义模型…</button>
        </div>
        : <form onSubmit={e => { e.preventDefault(); if (custom.trim()) select(custom.trim()) }}>
          <input aria-label="自定义模型名称" placeholder="输入模型名称" maxLength={64} autoFocus value={custom}
            onChange={e => change(e.target.value)} />
          <button type="submit" disabled={!custom.trim()}>确定</button>
        </form>}
    </div>}
  </div>
}
