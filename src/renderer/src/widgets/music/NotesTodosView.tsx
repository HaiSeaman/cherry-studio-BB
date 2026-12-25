import { db } from '@renderer/databases'
import { bumpActivity } from '@renderer/pages/notes/services/hubHelpers'
import type { HubTodo } from '@renderer/pages/notes/types'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash2 } from 'lucide-react'
import { type FC, useEffect, useRef, useState } from 'react'

/**
 * 挂件关闭前兜底：待保存草稿（NotesView 输入时写入；卸载/关闭时据此落库）
 * 关闭挂件（✕/托盘/设置开关）时先落库再销毁窗口，避免丢失 500ms 防抖窗口内输入
 */
const pendingDraft: { id: number; content: string } = { id: 0, content: '' }

/** 立即把最新待保存草稿写入 Dexie（幂等；无待保存内容时直接返回） */
export async function flushPendingDraft(): Promise<void> {
  if (pendingDraft.id) {
    const { id, content } = pendingDraft
    await db.hub_notes
      .update(id, { content, updatedAt: Date.now() })
      .then(() => {
        if (pendingDraft.id === id && pendingDraft.content === content) pendingDraft.id = 0
      })
      .catch(() => {})
  }
}

/**
 * 便签视图（原桌面便签挂件上半区，合并进桌面助手后独占整个 body）。
 * 数据层与主程序共享同一 Dexie，useLiveQuery 跨窗口实时双向同步。
 * 挂件内始终挂载（切换视图仅 CSS 隐藏），保证草稿防抖与 pagehide 兜底不被卸载打断。
 */
const NotesView: FC = () => {
  const notes = useLiveQuery(async () => (await db.hub_notes.where('status').equals('active').toArray()) ?? [], [], [])
  const sorted = (notes ?? []).slice().sort((a, b) => b.updatedAt - a.updatedAt)

  const [noteId, setNoteId] = useState<number | null>(null)
  const current = sorted.find((n) => n.id === noteId) ?? sorted[0]

  const [draft, setDraft] = useState('')
  const [dirty, setDirty] = useState(false)
  const knownContentRef = useRef<string | null>(null)
  const knownIdRef = useRef<number | null>(null)

  // 草稿同步：切换便签无条件重置；外部更新仅在无未保存草稿时跟随（避免光标跳动）
  useEffect(() => {
    const c = current?.content ?? ''
    if (current?.id !== knownIdRef.current) {
      setDraft(c)
      setDirty(false)
    } else if (!dirty && c !== knownContentRef.current) {
      setDraft(c)
    }
    knownContentRef.current = c
    knownIdRef.current = current?.id ?? null
  }, [current?.id, current?.content, dirty])

  // 500ms 防抖自动保存（与主程序 NoteEditor 同节奏）
  useEffect(() => {
    if (!dirty || current?.id == null) return
    const id = current.id
    pendingDraft.id = id
    pendingDraft.content = draft
    const t = window.setTimeout(() => {
      void db.hub_notes.update(id, { content: draft, updatedAt: Date.now() }).then(() => {
        // 仅在本次草稿仍是最新版本时清空待保存标记并置为已保存：
        // 若落库期间用户又输入了新内容，不能把 dirty 清掉（否则新草稿的定时器被取消导致丢字）
        if (pendingDraft.id === id && pendingDraft.content === draft) {
          pendingDraft.id = 0
          setDirty(false)
        }
      })
    }, 500)
    return () => window.clearTimeout(t)
  }, [draft, dirty, current?.id])

  // 页面将被卸载（窗口关闭/隐藏/刷新）：先落库待保存草稿，避免数据丢失
  useEffect(() => {
    const flush = () => {
      if (pendingDraft.id) void flushPendingDraft()
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  // 切换/新建前冲刷未保存草稿，避免丢失
  const saveNow = () => {
    if (dirty && current?.id != null) {
      const id = current.id
      pendingDraft.id = 0 // 切换目标立即落库，此后关闭兜底不再误写已切换的旧便签
      void db.hub_notes.update(id, { content: draft, updatedAt: Date.now() })
      setDirty(false)
    }
  }

  const addNote = async () => {
    saveNow()
    const now = Date.now()
    const id = await db.hub_notes.add({ content: '', createdAt: now, updatedAt: now, status: 'active' })
    setNoteId(id as number)
  }

  const removeNote = async () => {
    if (current?.id == null) return
    if (pendingDraft.id === current.id) pendingDraft.id = 0 // 删除的正是待保存便签时清理标记，避免关闭时把草稿写回已删除便签
    await db.hub_notes.update(current.id, { status: 'trashed', trashedAt: Date.now() })
    setNoteId(null)
  }

  const preview = (s: string) =>
    s
      .split('\n')
      .find((l) => l.trim())
      ?.trim()
      .slice(0, 20) ?? ''

  return (
    <section className="notes">
      <div className="section-head">
        <select
          value={current?.id ?? ''}
          disabled={sorted.length === 0}
          onChange={(e) => {
            saveNow()
            setNoteId(Number(e.target.value))
          }}>
          {sorted.length === 0 && <option value="">暂无便签</option>}
          {sorted.map((n) => (
            <option key={n.id} value={n.id}>
              {preview(n.content) || '空白便签'}
            </option>
          ))}
        </select>
        <button type="button" className="tool-btn" title="新建便签" onClick={() => void addNote()}>
          <Plus size={14} />
        </button>
        <button
          type="button"
          className="tool-btn"
          title="删除当前便签"
          disabled={!current}
          onClick={() => void removeNote()}>
          <Trash2 size={13} />
        </button>
        <span className="save-hint">{dirty ? '保存中…' : '已保存'}</span>
      </div>
      <textarea
        value={draft}
        disabled={!current}
        placeholder={current ? '输入内容，自动保存…' : '点击 + 新建第一条便签'}
        onChange={(e) => {
          setDraft(e.target.value)
          setDirty(true)
        }}
      />
    </section>
  )
}

/** 待办视图（原桌面便签挂件下半区，合并进桌面助手后独占整个 body） */
const TodosView: FC = () => {
  const todos = useLiveQuery(async () => (await db.hub_todos.where('status').equals('active').toArray()) ?? [], [], [])
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all')
  const [input, setInput] = useState('')

  const sorted = (todos ?? [])
    .slice()
    .sort((a, b) => (a.done !== b.done ? (a.done ? 1 : -1) : b.createdAt - a.createdAt))
  const list = sorted.filter((t) => (filter === 'all' ? true : filter === 'active' ? !t.done : t.done))
  const undone = sorted.filter((t) => !t.done).length

  const addTodo = async () => {
    const text = input.trim()
    if (!text) return
    const now = Date.now()
    await db.hub_todos.add({ text, done: false, createdAt: now, updatedAt: now, status: 'active' })
    setInput('')
  }

  const toggleTodo = async (t: HubTodo) => {
    if (t.id == null) return
    const id = t.id
    // 事务内读取最新状态再切换：快速连点同一行不会都基于旧状态算出相同结果（且重复计活跃度）
    const becameDone = await db.transaction('rw', db.hub_todos, async () => {
      const row = await db.hub_todos.get(id)
      if (!row) return false
      const done = !row.done
      await db.hub_todos.update(id, {
        done,
        updatedAt: Date.now(),
        completedAt: done ? Date.now() : undefined
      })
      return done && !row.done
    })
    // 未完成→完成计入热力图（与主程序 TodoPanel 共用同一实现）
    if (becameDone) await bumpActivity('todo')
  }

  return (
    <section className="todos">
      <div className="section-head">
        <div className="tabs">
          <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
            全部
          </button>
          <button type="button" className={filter === 'active' ? 'active' : ''} onClick={() => setFilter('active')}>
            进行中
          </button>
          <button type="button" className={filter === 'done' ? 'active' : ''} onClick={() => setFilter('done')}>
            已完成
          </button>
        </div>
        <span className="count">{undone} 项待完成</span>
      </div>
      <div className="todo-list">
        {list.length === 0 ? (
          <div className="empty">没有{filter === 'done' ? '已完成' : filter === 'active' ? '进行中' : ''}待办</div>
        ) : (
          list.map((t) => (
            <div key={t.id} className="todo-row">
              <button
                type="button"
                className={`checkbox ${t.done ? 'checked' : ''}`}
                role="checkbox"
                aria-checked={t.done}
                onClick={() => void toggleTodo(t)}>
                {t.done && <span>✓</span>}
              </button>
              <span className={`todo-text ${t.done ? 'done' : ''}`}>{t.text}</span>
            </div>
          ))
        )}
      </div>
      <div className="input-bar">
        <input
          placeholder="添加待办，回车确认…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            // 中文输入法组词确认的 Enter 不新增待办
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) void addTodo()
          }}
        />
      </div>
    </section>
  )
}

export default NotesView
export { NotesView, TodosView }
