import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import type { Shape, Point, TransformHandle } from '../../types'
import { useAppContext } from '../../store'
import { 
  screenToCanvas, 
  getTransformHandles, 
  pointInRotatedRect,
  boxOverlapsShape,
  generateId,
  getBoundingBox,
  getShapeCenter,
} from '../../utils'
import './Canvas.css'

interface CanvasProps {}

const getShapePoints = (shape: Shape): Point[] => {
  if (shape.type === 'pencil' || shape.type === 'line') {
    return (shape as any).points || []
  }
  return []
}

const renderShape = (shape: Shape, isEditing: boolean): React.ReactNode => {
  if (shape.hidden) return null

  const opacity = shape.opacity / 100
  const strokeWidth = shape.strokeWidth
  
  const baseStyle: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 0,
    transformOrigin: 'center center',
    transform: `translate(${shape.x}px, ${shape.y}px) rotate(${shape.rotation}deg)`,
    opacity,
    pointerEvents: shape.locked ? 'none' : 'auto',
  }

  switch (shape.type) {
    case 'rectangle':
      return (
        <g style={baseStyle}>
          <rect
            x={0}
            y={0}
            width={shape.width}
            height={shape.height}
            fill={shape.fill}
            stroke={shape.stroke}
            strokeWidth={strokeWidth}
          />
        </g>
      )

    case 'circle':
      return (
        <g style={baseStyle}>
          <ellipse
            cx={shape.width / 2}
            cy={shape.height / 2}
            rx={shape.width / 2}
            ry={shape.height / 2}
            fill={shape.fill}
            stroke={shape.stroke}
            strokeWidth={strokeWidth}
          />
        </g>
      )

    case 'triangle':
      const trianglePath = `M ${shape.width / 2} 0 L ${shape.width} ${shape.height} L 0 ${shape.height} Z`
      return (
        <g style={baseStyle}>
          <path
            d={trianglePath}
            fill={shape.fill}
            stroke={shape.stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        </g>
      )

    case 'arrow':
      const arrowPath = `M 0 ${shape.height / 2} L ${shape.width - shape.height} ${shape.height / 2} M ${shape.width - shape.height} ${shape.height / 2} L ${shape.width - shape.height / 2} 0 M ${shape.width - shape.height} ${shape.height / 2} L ${shape.width - shape.height / 2} ${shape.height} M ${shape.width - shape.height} ${shape.height / 2} L ${shape.width} ${shape.height / 2}`
      return (
        <g style={baseStyle}>
          <path
            d={arrowPath}
            fill="none"
            stroke={shape.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )

    case 'line':
    case 'pencil':
      const points = getShapePoints(shape)
      if (points.length < 2) return null
      
      const pathData = points.map((p, i) => 
        `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
      ).join(' ')

      return (
        <g style={baseStyle}>
          <path
            d={pathData}
            fill="none"
            stroke={shape.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )

    case 'text':
      const textShape = shape as any
      if (isEditing) return null
      return (
        <g style={baseStyle}>
          <text
            x={0}
            y={textShape.fontSize}
            fontSize={textShape.fontSize}
            fontFamily={textShape.fontFamily}
            fontWeight={textShape.fontWeight}
            fill={shape.fill}
            textAnchor={textShape.textAlign}
          >
            {textShape.text}
          </text>
        </g>
      )

    case 'group':
      return null

    default:
      return null
  }
}

export const Canvas: React.FC<CanvasProps> = () => {
  const { state, dispatch } = useAppContext()
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const tempShapeRef = useRef<Shape | null>(null)
  const dragOffsetRef = useRef<{ x: number; y: number } | null>(null)
  const selectedShapesRef = useRef<Shape[]>([])
  const lastXRef = useRef<number>(0)
  const lastYRef = useRef<number>(0)
  const clickTimerRef = useRef<NodeJS.Timeout | null>(null)
  
  const [editingTextShapeId, setEditingTextShapeId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const textInputRef = useRef<HTMLInputElement>(null)

  const selectedShapes = useMemo(() => {
    const shapes = state.shapes.filter(shape => 
      state.selection.shapeIds.includes(shape.id) && !shape.hidden && !shape.locked
    )
    selectedShapesRef.current = shapes
    return shapes
  }, [state.shapes, state.selection.shapeIds])

  const sortedShapes = useMemo(() => {
    return [...state.shapes].sort((a, b) => a.zIndex - b.zIndex)
  }, [state.shapes])

  const selectionBoundingBox = useMemo(() => {
    if (selectedShapes.length === 0) return null
    return getBoundingBox(selectedShapes)
  }, [selectedShapes])

  const allTransformHandles = useMemo(() => {
    if (selectedShapes.length !== 1) return []
    return getTransformHandles(selectedShapes[0])
  }, [selectedShapes])

  const editingTextShape = useMemo(() => {
    if (!editingTextShapeId) return null
    return state.shapes.find(s => s.id === editingTextShapeId)
  }, [editingTextShapeId, state.shapes])

  const getMousePosition = useCallback((e: React.MouseEvent): Point => {
    if (!containerRef.current) return { x: 0, y: 0 }
    const rect = containerRef.current.getBoundingClientRect()
    return screenToCanvas(
      e.clientX - rect.left,
      e.clientY - rect.top,
      state.canvas.offsetX,
      state.canvas.offsetY,
      state.canvas.zoom
    )
  }, [state.canvas])

  const createShape = useCallback((type: string, startX: number, startY: number): Shape => {
    const baseShape: Omit<Shape, 'id' | 'type' | 'createdAt' | 'updatedAt'> = {
      x: startX,
      y: startY,
      width: 0,
      height: 0,
      rotation: 0,
      fill: '#89b4fa',
      stroke: '#313244',
      strokeWidth: 2,
      opacity: 100,
      locked: false,
      hidden: false,
      zIndex: state.shapes.length,
    }

    const now = Date.now()

    switch (type) {
      case 'rectangle':
        return { ...baseShape, id: generateId(), type: 'rectangle', createdAt: now, updatedAt: now }
      case 'circle':
        return { ...baseShape, id: generateId(), type: 'circle', createdAt: now, updatedAt: now }
      case 'triangle':
        return { ...baseShape, id: generateId(), type: 'triangle', createdAt: now, updatedAt: now }
      case 'arrow':
        return { ...baseShape, id: generateId(), type: 'arrow', fill: 'transparent', createdAt: now, updatedAt: now }
      case 'line':
        return { 
          ...baseShape, 
          id: generateId(), 
          type: 'line', 
          fill: 'transparent',
          points: [{ x: startX, y: startY }],
          createdAt: now, 
          updatedAt: now 
        } as any
      case 'pencil':
        return { 
          ...baseShape, 
          id: generateId(), 
          type: 'pencil', 
          fill: 'transparent',
          points: [{ x: startX, y: startY }],
          createdAt: now, 
          updatedAt: now 
        } as any
      case 'text':
        return { 
          ...baseShape, 
          id: generateId(), 
          type: 'text',
          text: '双击编辑',
          fontSize: 24,
          fontFamily: 'Arial',
          fontWeight: 'normal',
          textAlign: 'left',
          stroke: 'transparent',
          strokeWidth: 0,
          createdAt: now, 
          updatedAt: now 
        } as any
      default:
        return { ...baseShape, id: generateId(), type: 'rectangle', createdAt: now, updatedAt: now }
    }
  }, [state.shapes.length])

  const startTextEdit = useCallback((shape: Shape) => {
    if (shape.type !== 'text') return
    const textShape = shape as any
    setEditingTextShapeId(shape.id)
    setEditValue(textShape.text)
    
    setTimeout(() => {
      textInputRef.current?.focus()
      textInputRef.current?.select()
    }, 10)
  }, [])

  const finishTextEdit = useCallback((cancel = false) => {
    if (!editingTextShapeId) return
    
    if (!cancel) {
      dispatch({ type: 'SAVE_HISTORY' })
      dispatch({ 
        type: 'UPDATE_SHAPE', 
        payload: { 
          id: editingTextShapeId, 
          updates: { text: editValue || ' ' } 
        } 
      })
    }
    
    setEditingTextShapeId(null)
    setEditValue('')
  }, [editingTextShapeId, editValue, dispatch])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return
    if (editingTextShapeId) {
      finishTextEdit()
      return
    }
    
    const pos = getMousePosition(e)
    lastXRef.current = pos.x
    lastYRef.current = pos.y

    if (e.altKey || e.button === 1) {
      dispatch({ type: 'SET_PANNING', payload: true })
      dispatch({ type: 'SET_DRAG_START', payload: { x: e.clientX, y: e.clientY } })
      return
    }

    if (state.isPanning) return

    if (state.currentTool === 'select') {
      if (state.boxSelection) return

      const clickedHandle = allTransformHandles.find(handle => {
        const dist = Math.sqrt(
          Math.pow(pos.x - handle.x, 2) + Math.pow(pos.y - handle.y, 2)
        )
        return dist < 8 / state.canvas.zoom
      })

      if (clickedHandle && selectedShapes.length === 1) {
        if (clickedHandle.position === 'rotate') {
          dispatch({ type: 'SET_ROTATING', payload: true })
        } else {
          dispatch({ type: 'SET_RESIZING', payload: true })
        }
        dispatch({ type: 'SET_SELECTED_HANDLE', payload: clickedHandle.id })
        dispatch({ type: 'SET_DRAG_START', payload: pos })
        dispatch({ type: 'SAVE_HISTORY' })
        return
      }

      const clickedShape = [...sortedShapes].reverse().find(shape => {
        if (shape.hidden || shape.locked || shape.type === 'group') return false
        
        if (shape.type === 'pencil' || shape.type === 'line') {
          const points = (shape as any).points || []
          return points.some(p => {
            const dist = Math.sqrt(Math.pow(pos.x - p.x, 2) + Math.pow(pos.y - p.y, 2))
            return dist < 10 / state.canvas.zoom
          })
        }
        
        return pointInRotatedRect(pos, shape)
      })

      if (clickedShape) {
        if (e.ctrlKey || e.metaKey) {
          if (state.selection.shapeIds.includes(clickedShape.id)) {
            dispatch({ type: 'REMOVE_FROM_SELECTION', payload: clickedShape.id })
          } else {
            dispatch({ type: 'ADD_TO_SELECTION', payload: clickedShape.id })
          }
        } else {
          if (!state.selection.shapeIds.includes(clickedShape.id)) {
            dispatch({ type: 'SET_SELECTION', payload: [clickedShape.id] })
          }
          
          if (clickedShape.type === 'text') {
            if (clickTimerRef.current) {
              clearTimeout(clickTimerRef.current)
              clickTimerRef.current = null
              startTextEdit(clickedShape)
              return
            }
            
            clickTimerRef.current = setTimeout(() => {
              clickTimerRef.current = null
              dispatch({ type: 'SET_DRAGGING', payload: true })
              dispatch({ type: 'SET_DRAG_START', payload: pos })
              
              const shape = state.shapes.find(s => s.id === clickedShape.id)
              if (shape) {
                dragOffsetRef.current = { x: pos.x - shape.x, y: pos.y - shape.y }
              }
              dispatch({ type: 'SAVE_HISTORY' })
            }, 250)
            return
          }
          
          dispatch({ type: 'SET_DRAGGING', payload: true })
          dispatch({ type: 'SET_DRAG_START', payload: pos })
          
          const shape = state.shapes.find(s => s.id === clickedShape.id)
          if (shape) {
            dragOffsetRef.current = { x: pos.x - shape.x, y: pos.y - shape.y }
          }
          dispatch({ type: 'SAVE_HISTORY' })
        }
      } else {
        if (clickTimerRef.current) {
          clearTimeout(clickTimerRef.current)
          clickTimerRef.current = null
        }
        
        dispatch({ type: 'SET_BOX_SELECTION', payload: {
          startX: pos.x,
          startY: pos.y,
          currentX: pos.x,
          currentY: pos.y,
          active: true,
        }})
        dispatch({ type: 'CLEAR_SELECTION' })
      }
    } else {
      dispatch({ type: 'SAVE_HISTORY' })
      tempShapeRef.current = createShape(state.currentTool, pos.x, pos.y)
      dispatch({ type: 'SET_DRAGGING', payload: true })
      dispatch({ type: 'SET_DRAG_START', payload: pos })
    }
  }, [
    state.currentTool, 
    state.isPanning, 
    state.canvas.zoom,
    state.shapes,
    state.selection.shapeIds,
    state.boxSelection,
    editingTextShapeId,
    getMousePosition, 
    sortedShapes,
    selectedShapes,
    allTransformHandles,
    createShape,
    finishTextEdit,
    startTextEdit,
    dispatch
  ])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const pos = getMousePosition(e)
    const dx = pos.x - lastXRef.current
    const dy = pos.y - lastYRef.current
    lastXRef.current = pos.x
    lastYRef.current = pos.y

    if (state.isPanning && state.dragStart) {
      const clientDx = e.clientX - state.dragStart.x
      const clientDy = e.clientY - state.dragStart.y
      dispatch({ 
        type: 'SET_CANVAS', 
        payload: { 
          offsetX: state.canvas.offsetX + clientDx,
          offsetY: state.canvas.offsetY + clientDy
        } 
      })
      dispatch({ type: 'SET_DRAG_START', payload: { x: e.clientX, y: e.clientY } })
      return
    }

    if (state.boxSelection && state.boxSelection.active) {
      dispatch({ 
        type: 'SET_BOX_SELECTION', 
        payload: { ...state.boxSelection, currentX: pos.x, currentY: pos.y }
      })

      const box = {
        x1: state.boxSelection.startX,
        y1: state.boxSelection.startY,
        x2: pos.x,
        y2: pos.y,
      }

      const overlappedShapes = state.shapes.filter(shape => {
        if (shape.hidden || shape.locked || shape.type === 'group') return false
        return boxOverlapsShape(box, shape)
      }).map(s => s.id)

      dispatch({ type: 'SET_SELECTION', payload: overlappedShapes })
      return
    }

    if (state.isResizing && state.selectedHandle && selectedShapes.length === 1) {
      const shape = selectedShapes[0]
      const handlePosition = state.selectedHandle as TransformHandle['position']
      
      if (!state.dragStart) return

      const dragDx = pos.x - state.dragStart.x
      const dragDy = pos.y - state.dragStart.y
      const center = getShapeCenter(shape)

      let newX = shape.x
      let newY = shape.y
      let newWidth = shape.width
      let newHeight = shape.height

      switch (handlePosition) {
        case 'nw':
          newX = shape.x + dragDx
          newY = shape.y + dragDy
          newWidth = shape.width - dragDx
          newHeight = shape.height - dragDy
          break
        case 'n':
          newY = shape.y + dragDy
          newHeight = shape.height - dragDy
          break
        case 'ne':
          newY = shape.y + dragDy
          newWidth = shape.width + dragDx
          newHeight = shape.height - dragDy
          break
        case 'w':
          newX = shape.x + dragDx
          newWidth = shape.width - dragDx
          break
        case 'e':
          newWidth = shape.width + dragDx
          break
        case 'sw':
          newX = shape.x + dragDx
          newWidth = shape.width - dragDx
          newHeight = shape.height + dragDy
          break
        case 's':
          newHeight = shape.height + dragDy
          break
        case 'se':
          newWidth = shape.width + dragDx
          newHeight = shape.height + dragDy
          break
      }

      if (newWidth < 10) {
        newWidth = 10
        if (handlePosition.includes('w')) {
          newX = center.x - 5
        }
      }
      if (newHeight < 10) {
        newHeight = 10
        if (handlePosition.includes('n')) {
          newY = center.y - 5
        }
      }

      dispatch({ 
        type: 'UPDATE_SHAPE', 
        payload: { 
          id: shape.id, 
          updates: { x: newX, y: newY, width: newWidth, height: newHeight } 
        } 
      })
      dispatch({ type: 'SET_DRAG_START', payload: pos })
      return
    }

    if (state.isRotating && selectedShapes.length === 1) {
      const shape = selectedShapes[0]
      const center = getShapeCenter(shape)
      const angle = Math.atan2(pos.y - center.y, pos.x - center.x)
      const degrees = angle * (180 / Math.PI)
      
      dispatch({ 
        type: 'UPDATE_SHAPE', 
        payload: { id: shape.id, updates: { rotation: degrees } } 
      })
      return
    }

    if (state.isDragging) {
      if (tempShapeRef.current) {
        const tempShape = tempShapeRef.current
        
        if (tempShape.type === 'pencil' || tempShape.type === 'line') {
          const points = (tempShape as any).points || []
          const newPoints = [...points, { x: pos.x, y: pos.y }]
          
          const minX = Math.min(...newPoints.map(p => p.x))
          const maxX = Math.max(...newPoints.map(p => p.x))
          const minY = Math.min(...newPoints.map(p => p.y))
          const maxY = Math.max(...newPoints.map(p => p.y))
          
          tempShapeRef.current = {
            ...tempShape,
            points: newPoints,
            x: minX,
            y: minY,
            width: Math.max(maxX - minX, 1),
            height: Math.max(maxY - minY, 1),
          } as any
        } else {
          const startPos = state.dragStart || { x: pos.x, y: pos.y }
          let x = Math.min(startPos.x, pos.x)
          let y = Math.min(startPos.y, pos.y)
          let width = Math.abs(pos.x - startPos.x)
          let height = Math.abs(pos.y - startPos.y)
          
          if (e.shiftKey) {
            const size = Math.max(width, height)
            width = size
            height = size
            
            if (pos.x < startPos.x) x = startPos.x - size
            if (pos.y < startPos.y) y = startPos.y - size
          }
          
          tempShapeRef.current = {
            ...tempShape,
            x,
            y,
            width: Math.max(width, 5),
            height: Math.max(height, 5),
          }
        }
      } else if (selectedShapes.length > 0 && dragOffsetRef.current) {
        selectedShapes.forEach(shape => {
          dispatch({ 
            type: 'UPDATE_SHAPE', 
            payload: { 
              id: shape.id, 
              updates: { 
                x: shape.x + dx, 
                y: shape.y + dy 
              } 
            } 
          })
        })
      }
    }
  }, [
    state.isPanning,
    state.isDragging,
    state.isResizing,
    state.isRotating,
    state.dragStart,
    state.canvas,
    state.selectedHandle,
    state.shapes,
    state.boxSelection,
    getMousePosition,
    selectedShapes,
    dispatch
  ])

  const handleMouseUp = useCallback(() => {
    if (state.isPanning) {
      dispatch({ type: 'SET_PANNING', payload: false })
      dispatch({ type: 'SET_DRAG_START', payload: null })
      return
    }

    if (state.boxSelection) {
      dispatch({ type: 'SET_BOX_SELECTION', payload: null })
      return
    }

    if (tempShapeRef.current) {
      const tempShape = tempShapeRef.current
      
      if (tempShape.type === 'text') {
        dispatch({ type: 'ADD_SHAPE', payload: { ...tempShape, width: 200, height: 40 } })
        const newTextShape = { ...tempShape, width: 200, height: 40 }
        setTimeout(() => {
          const addedShape = state.shapes.find(s => 
            s.type === 'text' && 
            Math.abs(s.x - tempShape.x) < 1 && 
            Math.abs(s.y - tempShape.y) < 1
          )
          if (addedShape) {
            startTextEdit(addedShape)
          }
        }, 50)
      } else if ((tempShape.type === 'pencil' || tempShape.type === 'line') && 
          (tempShape as any).points && (tempShape as any).points.length > 1) {
        dispatch({ type: 'ADD_SHAPE', payload: tempShape })
      } else if (tempShape.width > 5 && tempShape.height > 5) {
        dispatch({ type: 'ADD_SHAPE', payload: tempShape })
      }
      
      tempShapeRef.current = null
    }

    dispatch({ type: 'SET_DRAGGING', payload: false })
    dispatch({ type: 'SET_RESIZING', payload: false })
    dispatch({ type: 'SET_ROTATING', payload: false })
    dispatch({ type: 'SET_DRAG_START', payload: null })
    dispatch({ type: 'SET_SELECTED_HANDLE', payload: null })
    dragOffsetRef.current = null
  }, [
    state.isPanning,
    state.boxSelection,
    state.shapes,
    startTextEdit,
    dispatch
  ])

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    
    const container = containerRef.current
    if (!container) return

    const rect = container.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top
    
    const zoomFactor = e.deltaY > 0 ? 0.95 : 1.05
    let newZoom = state.canvas.zoom * zoomFactor
    
    if (newZoom < 0.001) newZoom = 0.001
    if (newZoom > 100) newZoom = 100
    
    const newOffsetX = mouseX - (mouseX - state.canvas.offsetX) * (newZoom / state.canvas.zoom)
    const newOffsetY = mouseY - (mouseY - state.canvas.offsetY) * (newZoom / state.canvas.zoom)

    dispatch({ 
      type: 'SET_CANVAS', 
      payload: { zoom: newZoom, offsetX: newOffsetX, offsetY: newOffsetY } 
    })
  }, [state.canvas, dispatch])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (editingTextShapeId) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault()
          finishTextEdit()
        } else if (e.key === 'Escape') {
          e.preventDefault()
          finishTextEdit(true)
        }
        return
      }
      
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selection.shapeIds.length > 0) {
          dispatch({ type: 'SAVE_HISTORY' })
          dispatch({ type: 'DELETE_SHAPES', payload: state.selection.shapeIds })
        }
        return
      }

      if (e.key === 'Escape') {
        dispatch({ type: 'CLEAR_SELECTION' })
        return
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        dispatch({ type: 'UNDO' })
        return
      }

      if ((e.ctrlKey || e.metaKey) && ((e.key === 'z' && e.shiftKey) || e.key === 'y')) {
        e.preventDefault()
        dispatch({ type: 'REDO' })
        return
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault()
        const allSelectable = state.shapes
          .filter(s => !s.hidden && !s.locked && s.type !== 'group')
          .map(s => s.id)
        dispatch({ type: 'SET_SELECTION', payload: allSelectable })
        return
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'g') {
        e.preventDefault()
        if (state.selection.shapeIds.length >= 2) {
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
          } as any
          
          dispatch({ type: 'ADD_SHAPE', payload: groupShape })
          dispatch({ type: 'SET_SELECTION', payload: [groupId] })
        }
        return
      }

      const toolKeys: Record<string, string> = {
        'v': 'select',
        'r': 'rectangle',
        'o': 'circle',
        't': 'triangle',
        'l': 'line',
        'a': 'arrow',
        'p': 'pencil',
        'x': 'text',
      }
      
      if (toolKeys[e.key.toLowerCase()]) {
        const tool = toolKeys[e.key.toLowerCase()] as any
        dispatch({ type: 'SET_TOOL', payload: tool })
        if (tool !== 'select') {
          dispatch({ type: 'CLEAR_SELECTION' })
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [state.selection.shapeIds, state.shapes, editingTextShapeId, finishTextEdit, dispatch])

  const renderGrid = useMemo(() => {
    const { offsetX, offsetY, zoom } = state.canvas
    const gridSize = 20 * zoom
    const offsetGridX = offsetX % gridSize
    const offsetGridY = offsetY % gridSize

    return (
      <pattern id="grid" width={gridSize} height={gridSize} patternUnits="userSpaceOnUse">
        <path
          d={`M ${gridSize} 0 L 0 0 0 ${gridSize}`}
          fill="none"
          stroke="#313244"
          strokeWidth={0.5}
        />
      </pattern>
    )
  }, [state.canvas])

  const editingInputStyle: React.CSSProperties | null = editingTextShape && editingTextShape.type === 'text' ? {
    position: 'absolute',
    left: editingTextShape.x * state.canvas.zoom + state.canvas.offsetX,
    top: editingTextShape.y * state.canvas.zoom + state.canvas.offsetY,
    fontSize: (editingTextShape as any).fontSize * state.canvas.zoom,
    fontFamily: (editingTextShape as any).fontFamily,
    fontWeight: (editingTextShape as any).fontWeight,
    color: editingTextShape.fill,
    background: 'rgba(30, 30, 46, 0.9)',
    border: '2px solid #89b4fa',
    borderRadius: 4,
    padding: '4px 8px',
    outline: 'none',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
    transform: `rotate(${editingTextShape.rotation}deg)`,
    transformOrigin: 'top left',
    zIndex: 1000,
    minWidth: 100,
  } : null

  return (
    <div 
      ref={containerRef}
      className="canvas-container"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      style={{ cursor: state.isPanning ? 'grabbing' : state.currentTool === 'select' ? 'default' : 'crosshair' }}
    >
      {editingTextShape && editingInputStyle && (
        <input
          ref={textInputRef}
          type="text"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={() => finishTextEdit()}
          style={editingInputStyle}
          placeholder="输入文字..."
        />
      )}
      
      <svg
        ref={svgRef}
        className="canvas-svg"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          transform: `translate(${state.canvas.offsetX}px, ${state.canvas.offsetY}px) scale(${state.canvas.zoom})`,
          transformOrigin: '0 0',
        }}
      >
        <defs>
          {renderGrid}
        </defs>
        
        <rect
          x={-1000000}
          y={-1000000}
          width={2000000}
          height={2000000}
          fill="#1a1a2e"
          style={{ pointerEvents: 'none' }}
        />
        
        <rect
          x={-1000000}
          y={-1000000}
          width={2000000}
          height={2000000}
          fill="url(#grid)"
          style={{ pointerEvents: 'none' }}
        />

        {sortedShapes.map(shape => (
          <g key={shape.id}>
            {renderShape(shape, shape.id === editingTextShapeId)}
          </g>
        ))}

        {tempShapeRef.current && renderShape(tempShapeRef.current, false)}

        {selectionBoundingBox && !editingTextShapeId && (
          <g>
            <rect
              x={selectionBoundingBox.x}
              y={selectionBoundingBox.y}
              width={selectionBoundingBox.width}
              height={selectionBoundingBox.height}
              fill="none"
              stroke="#89b4fa"
              strokeWidth={1 / state.canvas.zoom}
              strokeDasharray={`${4 / state.canvas.zoom} ${4 / state.canvas.zoom}`}
              style={{ pointerEvents: 'none' }}
            />
            
            {allTransformHandles.map(handle => (
              <g key={handle.id}>
                {handle.position === 'rotate' ? (
                  <>
                    <line
                      x1={handle.x}
                      y1={handle.y}
                      x2={handle.x}
                      y2={handle.y + 20 / state.canvas.zoom}
                      stroke="#89b4fa"
                      strokeWidth={1 / state.canvas.zoom}
                    />
                    <circle
                      cx={handle.x}
                      cy={handle.y}
                      r={6 / state.canvas.zoom}
                      fill="#1e1e2e"
                      stroke="#89b4fa"
                      strokeWidth={1 / state.canvas.zoom}
                      style={{ cursor: 'grab' }}
                    />
                  </>
                ) : (
                  <rect
                    x={handle.x - 6 / state.canvas.zoom}
                    y={handle.y - 6 / state.canvas.zoom}
                    width={12 / state.canvas.zoom}
                    height={12 / state.canvas.zoom}
                    fill="white"
                    stroke="#89b4fa"
                    strokeWidth={1 / state.canvas.zoom}
                    style={{ cursor: handle.cursor }}
                  />
                )}
              </g>
            ))}
          </g>
        )}

        {state.boxSelection && state.boxSelection.active && (
          <rect
            x={Math.min(state.boxSelection.startX, state.boxSelection.currentX)}
            y={Math.min(state.boxSelection.startY, state.boxSelection.currentY)}
            width={Math.abs(state.boxSelection.currentX - state.boxSelection.startX)}
            height={Math.abs(state.boxSelection.currentY - state.boxSelection.startY)}
            fill="rgba(137, 180, 250, 0.1)"
            stroke="#89b4fa"
            strokeWidth={1 / state.canvas.zoom}
            strokeDasharray={`${4 / state.canvas.zoom} ${4 / state.canvas.zoom}`}
            style={{ pointerEvents: 'none' }}
          />
        )}
      </svg>
    </div>
  )
}
