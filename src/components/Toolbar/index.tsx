import React from 'react'
import type { ToolType } from '../../types'
import { useAppContext } from '../../store'
import './Toolbar.css'

interface ToolbarProps {}

const tools: { type: ToolType; label: string; icon: string }[] = [
  { type: 'select', label: '选择', icon: '↖' },
  { type: 'rectangle', label: '矩形', icon: '▢' },
  { type: 'circle', label: '圆形', icon: '○' },
  { type: 'triangle', label: '三角形', icon: '△' },
  { type: 'line', label: '直线', icon: '—' },
  { type: 'arrow', label: '箭头', icon: '→' },
  { type: 'pencil', label: '画笔', icon: '✎' },
  { type: 'text', label: '文字', icon: 'T' },
]

export const Toolbar: React.FC<ToolbarProps> = () => {
  const { state, dispatch } = useAppContext()

  const handleToolClick = (tool: ToolType) => {
    dispatch({ type: 'SET_TOOL', payload: tool })
    if (tool !== 'select') {
      dispatch({ type: 'CLEAR_SELECTION' })
    }
  }

  return (
    <div className="toolbar">
      <div className="toolbar-tools">
        {tools.map(tool => (
          <button
            key={tool.type}
            className={`toolbar-btn ${state.currentTool === tool.type ? 'active' : ''}`}
            onClick={() => handleToolClick(tool.type)}
            title={tool.label}
          >
            <span className="toolbar-icon">{tool.icon}</span>
          </button>
        ))}
      </div>

      <div className="toolbar-actions">
        <button
          className="toolbar-action-btn"
          onClick={() => dispatch({ type: 'UNDO' })}
          title="撤销 (Ctrl+Z)"
        >
          ↩
        </button>
        <button
          className="toolbar-action-btn"
          onClick={() => dispatch({ type: 'REDO' })}
          title="重做 (Ctrl+Shift+Z)"
        >
          ↪
        </button>
        <div className="toolbar-divider" />
        <span className="zoom-display">
          缩放: {Math.round(state.canvas.zoom * 100)}%
        </span>
      </div>
    </div>
  )
}
