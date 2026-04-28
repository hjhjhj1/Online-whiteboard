import React, { useMemo } from 'react'
import type { Shape } from '../../types'
import { useAppContext } from '../../store'
import './LayerPanel.css'

interface LayerPanelProps {}

const getShapeIcon = (type: Shape['type']): string => {
  switch (type) {
    case 'rectangle': return '▢'
    case 'circle': return '○'
    case 'triangle': return '△'
    case 'line': return '—'
    case 'arrow': return '→'
    case 'pencil': return '✎'
    case 'text': return 'T'
    case 'group': return '📦'
    default: return '▢'
  }
}

const getShapeName = (shape: Shape): string => {
  if (shape.type === 'text') {
    return (shape as any).text || '文字'
  }
  if (shape.type === 'group') {
    return '组合'
  }
  switch (shape.type) {
    case 'rectangle': return '矩形'
    case 'circle': return '圆形'
    case 'triangle': return '三角形'
    case 'line': return '直线'
    case 'arrow': return '箭头'
    case 'pencil': return '画笔'
    default: return '图形'
  }
}

export const LayerPanel: React.FC<LayerPanelProps> = () => {
  const { state, dispatch } = useAppContext()
  
  const sortedShapes = useMemo(() => {
    return [...state.shapes].sort((a, b) => b.zIndex - a.zIndex)
  }, [state.shapes])

  const handleSelect = (shapeId: string, e: React.MouseEvent) => {
    const shape = state.shapes.find(s => s.id === shapeId)
    if (shape?.locked) return

    if (e.ctrlKey || e.metaKey) {
      if (state.selection.shapeIds.includes(shapeId)) {
        dispatch({ type: 'REMOVE_FROM_SELECTION', payload: shapeId })
      } else {
        dispatch({ type: 'ADD_TO_SELECTION', payload: shapeId })
      }
    } else {
      dispatch({ type: 'SET_SELECTION', payload: [shapeId] })
    }
  }

  const handleToggleLock = (shapeId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const shape = state.shapes.find(s => s.id === shapeId)
    if (shape) {
      dispatch({ 
        type: 'UPDATE_SHAPE', 
        payload: { id: shapeId, updates: { locked: !shape.locked } } 
      })
    }
  }

  const handleToggleHidden = (shapeId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const shape = state.shapes.find(s => s.id === shapeId)
    if (shape) {
      dispatch({ 
        type: 'UPDATE_SHAPE', 
        payload: { id: shapeId, updates: { hidden: !shape.hidden } } 
      })
    }
  }

  const moveLayer = (direction: 'top' | 'bottom' | 'up' | 'down') => {
    if (state.selection.shapeIds.length === 0) return
    
    dispatch({ type: 'SAVE_HISTORY' })
    const sorted = [...state.shapes].sort((a, b) => a.zIndex - b.zIndex)
    const selectedIds = new Set(state.selection.shapeIds)
    
    if (direction === 'top') {
      const maxZIndex = Math.max(...sorted.map(s => s.zIndex))
      state.selection.shapeIds.forEach((id, i) => {
        dispatch({ 
          type: 'UPDATE_SHAPE', 
          payload: { id, updates: { zIndex: maxZIndex + 1 + i } } 
        })
      })
    } else if (direction === 'bottom') {
      const minZIndex = Math.min(...sorted.map(s => s.zIndex))
      state.selection.shapeIds.forEach((id, i) => {
        dispatch({ 
          type: 'UPDATE_SHAPE', 
          payload: { id, updates: { zIndex: minZIndex - 1 - i } } 
        })
      })
    } else if (direction === 'up') {
      const currentSorted = [...state.shapes].sort((a, b) => a.zIndex - b.zIndex)
      currentSorted.forEach((shape, index) => {
        if (selectedIds.has(shape.id) && index < currentSorted.length - 1) {
          const nextShape = currentSorted[index + 1]
          if (!selectedIds.has(nextShape.id)) {
            const tempZIndex = shape.zIndex
            dispatch({ 
              type: 'UPDATE_SHAPE', 
              payload: { id: shape.id, updates: { zIndex: nextShape.zIndex } } 
            })
            dispatch({ 
              type: 'UPDATE_SHAPE', 
              payload: { id: nextShape.id, updates: { zIndex: tempZIndex } } 
            })
          }
        }
      })
    } else if (direction === 'down') {
      const currentSorted = [...state.shapes].sort((a, b) => b.zIndex - a.zIndex)
      currentSorted.forEach((shape, index) => {
        if (selectedIds.has(shape.id) && index < currentSorted.length - 1) {
          const nextShape = currentSorted[index + 1]
          if (!selectedIds.has(nextShape.id)) {
            const tempZIndex = shape.zIndex
            dispatch({ 
              type: 'UPDATE_SHAPE', 
              payload: { id: shape.id, updates: { zIndex: nextShape.zIndex } } 
            })
            dispatch({ 
              type: 'UPDATE_SHAPE', 
              payload: { id: nextShape.id, updates: { zIndex: tempZIndex } } 
            })
          }
        }
      })
    }
  }

  const handleDelete = () => {
    if (state.selection.shapeIds.length === 0) return
    dispatch({ type: 'SAVE_HISTORY' })
    dispatch({ type: 'DELETE_SHAPES', payload: state.selection.shapeIds })
  }

  const handleGroup = () => {
    if (state.selection.shapeIds.length < 2) return
    
    dispatch({ type: 'SAVE_HISTORY' })
    
    const selectedShapes = state.shapes.filter(s => 
      state.selection.shapeIds.includes(s.id)
    )
    
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    
    selectedShapes.forEach(shape => {
      minX = Math.min(minX, shape.x)
      minY = Math.min(minY, shape.y)
      maxX = Math.max(maxX, shape.x + shape.width)
      maxY = Math.max(maxY, shape.y + shape.height)
    })
    
    const groupId = `group_${Date.now()}`
    
    selectedShapes.forEach(shape => {
      dispatch({ 
        type: 'UPDATE_SHAPE', 
        payload: { id: shape.id, updates: { groupId } } 
      })
    })
    
    const groupShape: Shape = {
      id: groupId,
      type: 'group',
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
      rotation: 0,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 100,
      locked: false,
      hidden: false,
      zIndex: Math.max(...selectedShapes.map(s => s.zIndex)) + 1,
      children: state.selection.shapeIds,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    
    dispatch({ type: 'ADD_SHAPE', payload: groupShape })
    dispatch({ type: 'SET_SELECTION', payload: [groupId] })
  }

  const handleUngroup = () => {
    if (state.selection.shapeIds.length === 0) return
    
    dispatch({ type: 'SAVE_HISTORY' })
    
    state.selection.shapeIds.forEach(id => {
      const shape = state.shapes.find(s => s.id === id)
      if (shape?.type === 'group') {
        const group = shape as any
        group.children?.forEach((childId: string) => {
          dispatch({ 
            type: 'UPDATE_SHAPE', 
            payload: { id: childId, updates: { groupId: undefined } } 
          })
        })
        dispatch({ type: 'DELETE_SHAPE', payload: id })
      }
    })
    
    dispatch({ type: 'CLEAR_SELECTION' })
  }

  return (
    <div className="layer-panel">
      <div className="layer-header">
        <h3>图层面板</h3>
        <div className="layer-count">
          {state.shapes.length} 个对象
        </div>
      </div>

      <div className="layer-toolbar">
        <button
          className="layer-tool-btn"
          onClick={() => moveLayer('top')}
          title="置顶"
          disabled={state.selection.shapeIds.length === 0}
        >
          ⬆
        </button>
        <button
          className="layer-tool-btn"
          onClick={() => moveLayer('up')}
          title="上移一层"
          disabled={state.selection.shapeIds.length === 0}
        >
          ↑
        </button>
        <button
          className="layer-tool-btn"
          onClick={() => moveLayer('down')}
          title="下移一层"
          disabled={state.selection.shapeIds.length === 0}
        >
          ↓
        </button>
        <button
          className="layer-tool-btn"
          onClick={() => moveLayer('bottom')}
          title="置底"
          disabled={state.selection.shapeIds.length === 0}
        >
          ⬇
        </button>
        <div className="layer-divider" />
        <button
          className="layer-tool-btn"
          onClick={handleGroup}
          title="组合 (Ctrl+G)"
          disabled={state.selection.shapeIds.length < 2}
        >
          📦
        </button>
        <button
          className="layer-tool-btn"
          onClick={handleUngroup}
          title="解散"
          disabled={state.selection.shapeIds.length === 0 || !state.shapes.some(s => state.selection.shapeIds.includes(s.id) && s.type === 'group')}
        >
          📤
        </button>
        <div className="layer-divider" />
        <button
          className="layer-tool-btn delete"
          onClick={handleDelete}
          title="删除 (Delete)"
          disabled={state.selection.shapeIds.length === 0}
        >
          🗑
        </button>
      </div>

      <div className="layer-list">
        {sortedShapes.length === 0 ? (
          <div className="layer-empty">
            <p>画布为空</p>
            <p>使用工具栏添加图形</p>
          </div>
        ) : (
          sortedShapes.map(shape => (
            <div
              key={shape.id}
              className={`layer-item ${
                state.selection.shapeIds.includes(shape.id) ? 'selected' : ''
              } ${shape.hidden ? 'hidden' : ''} ${shape.locked ? 'locked' : ''}`}
              onClick={(e) => handleSelect(shape.id, e)}
            >
              <span className="layer-icon">{getShapeIcon(shape.type)}</span>
              <span className="layer-name">{getShapeName(shape)}</span>
              <div className="layer-actions">
                <button
                  className={`layer-action ${shape.hidden ? 'active' : ''}`}
                  onClick={(e) => handleToggleHidden(shape.id, e)}
                  title={shape.hidden ? '显示' : '隐藏'}
                >
                  {shape.hidden ? '👁‍🗨' : '👁'}
                </button>
                <button
                  className={`layer-action ${shape.locked ? 'active' : ''}`}
                  onClick={(e) => handleToggleLock(shape.id, e)}
                  title={shape.locked ? '解锁' : '锁定'}
                >
                  {shape.locked ? '🔒' : '🔓'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
