import { Fragment, useEffect, useState } from 'react'
import './App.css'

const COLUMNS = [
  { id: 'todo', title: 'A fazer' },
  { id: 'doing', title: 'Em andamento' },
  { id: 'done', title: 'Concluído' },
]
const PRIORITIES = ['Alta', 'Média', 'Baixa']
const PALETTE = ['#fff3a3', '#ffd6a5', '#ffadad', '#fdcfe8', '#e4c1f9', '#bde0fe', '#a0e7e5', '#b9fbc0', '#d9d9d9', '#ffffff']
const KEY = 'sticky-kanban'

const SAMPLE = [
  { id: 'n1', columnId: 'todo', title: 'Preparar apresentação', priority: 'Alta', category: 'Trabalho', reason: 'Reunião com o cliente na sexta', execution: 'Montar 8 slides com os números do mês', color: PALETTE[0] },
  { id: 'n2', columnId: 'doing', title: 'Estudar React', priority: 'Média', category: 'Estudo', reason: 'Criar meu primeiro app', execution: '1 hora por dia seguindo a documentação', color: PALETTE[5] },
]

const blank = (columnId) => ({
  id: crypto.randomUUID(), columnId, title: '', priority: 'Média',
  category: '', reason: '', execution: '', color: PALETTE[0],
})

export default function App() {
  const [notes, setNotes] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) ?? SAMPLE } catch { return SAMPLE }
  })
  const [editing, setEditing] = useState(null) // { note, isNew }
  const [dragId, setDragId] = useState(null)
  const [over, setOver] = useState(null) // { col, index }

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(notes)), [notes])

  const moveNote = (id, columnId, index) =>
    setNotes((prev) => {
      const note = prev.find((n) => n.id === id)
      if (!note) return prev
      const rest = prev.filter((n) => n.id !== id)
      const before = rest.filter((n) => n.columnId === columnId)[index]
      const moved = { ...note, columnId }
      if (!before) return [...rest, moved]
      rest.splice(rest.indexOf(before), 0, moved)
      return rest
    })

  const onDragOver = (e, col) => {
    e.preventDefault()
    const cards = [...e.currentTarget.querySelectorAll('.note:not(.dragging)')]
    let index = cards.findIndex((c) => {
      const r = c.getBoundingClientRect()
      return e.clientY < r.top + r.height / 2
    })
    if (index < 0) index = cards.length
    if (over?.col !== col || over?.index !== index) setOver({ col, index })
  }

  const onDrop = (e) => {
    e.preventDefault()
    if (dragId && over) moveNote(dragId, over.col, over.index)
    setDragId(null)
    setOver(null)
  }

  const save = (n) => {
    setNotes((prev) => (prev.some((p) => p.id === n.id) ? prev.map((p) => (p.id === n.id ? n : p)) : [...prev, n]))
    setEditing(null)
  }
  const remove = (n) => {
    if (confirm('Excluir esta nota?')) {
      setNotes((prev) => prev.filter((p) => p.id !== n.id))
      setEditing(null)
    }
  }

  return (
    <div className="app">
      <header>
        <h1>Minhas notas</h1>
        <p>Arraste as notas entre as pilhas. Clique numa nota para editar.</p>
      </header>

      <main className="board">
        {COLUMNS.map((col) => {
          const colNotes = notes.filter((n) => n.columnId === col.id)
          let i = 0
          return (
            <section key={col.id} className="column">
              <div className="column-head">
                <h2>{col.title} <span>({colNotes.length})</span></h2>
                <button className="add" onClick={() => setEditing({ note: blank(col.id), isNew: true })} aria-label={`Nova nota em ${col.title}`}>+</button>
              </div>

              <div
                className="column-body"
                onDragOver={(e) => onDragOver(e, col.id)}
                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null) }}
                onDrop={onDrop}
              >
                {colNotes.length === 0 && <p className="empty">Clique em + para criar uma nota</p>}
                {colNotes.map((n) => {
                  const isDrag = n.id === dragId
                  const line = over?.col === col.id && over.index === i && !isDrag
                  if (!isDrag) i++
                  return (
                    <Fragment key={n.id}>
                      {line && <div className="drop-line" />}
                      <article
                        className={`note ${isDrag ? 'dragging' : ''}`}
                        style={{ background: n.color }}
                        draggable
                        onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; setDragId(n.id) }}
                        onDragEnd={() => { setDragId(null); setOver(null) }}
                        onClick={() => setEditing({ note: n, isNew: false })}
                      >
                        <h3>{n.title || 'Sem título'}</h3>
                        <div className="chips">
                          <span className={`chip p-${n.priority}`}>{n.priority}</span>
                          {n.category && <span className="chip outline">{n.category}</span>}
                        </div>
                        {n.reason && <p><b>Razão:</b> {n.reason}</p>}
                        {n.execution && <p><b>Execução:</b> {n.execution}</p>}
                      </article>
                    </Fragment>
                  )
                })}
                {over?.col === col.id && over.index === i && <div className="drop-line" />}
              </div>
            </section>
          )
        })}
      </main>

      {editing && <Editor {...editing} onSave={save} onDelete={remove} onClose={() => setEditing(null)} />}
    </div>
  )
}

function Editor({ note, isNew, onSave, onDelete, onClose }) {
  const [d, setD] = useState(note)
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value })

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={(e) => { e.preventDefault(); onSave(d) }}>
        <div className="preview" style={{ background: d.color }}>
          <input autoFocus value={d.title} onChange={set('title')} placeholder="Título" />
        </div>

        <label>Prioridade
          <div className="pills">
            {PRIORITIES.map((p) => (
              <button type="button" key={p} className={`pill p-${p} ${d.priority === p ? 'active' : ''}`} onClick={() => setD({ ...d, priority: p })}>{p}</button>
            ))}
          </div>
        </label>

        <label>Classe
          <input value={d.category} onChange={set('category')} placeholder="Ex.: Trabalho, Estudo, Casa" />
        </label>
        <label>Razão
          <textarea rows={3} value={d.reason} onChange={set('reason')} placeholder="Por que isso precisa ser feito?" />
        </label>
        <label>Forma de execução
          <textarea rows={3} value={d.execution} onChange={set('execution')} placeholder="Como vai ser feito?" />
        </label>

        <label>Cor da nota
          <div className="colors">
            {PALETTE.map((c) => (
              <button type="button" key={c} className={`swatch ${d.color === c ? 'active' : ''}`} style={{ background: c }} onClick={() => setD({ ...d, color: c })} aria-label={c} />
            ))}
            <input type="color" value={d.color} onChange={set('color')} title="Escolher outra cor" />
          </div>
        </label>

        <div className="actions">
          {!isNew && <button type="button" className="danger" onClick={() => onDelete(d)}>Excluir</button>}
          <span style={{ flex: 1 }} />
          <button type="button" onClick={onClose}>Cancelar</button>
          <button type="submit" className="primary">Salvar</button>
        </div>
      </form>
    </div>
  )
}
