import type { Shape, CanvasState, Selection, ToolType } from '../types'

export interface AppState {
  shapes: Shape[]
  canvas: CanvasState
  selection: Selection
  currentTool: ToolType
  isDragging: boolean
  isResizing: boolean
  isRotating: boolean
  isPanning: boolean
  dragStart: { x: number; y: number } | null
  selectedHandle: string | null
  pencilPoints: { x: number; y: number }[]
  boxSelection: {
    startX: number
    startY: number
    currentX: number
    currentY: number
    active: boolean
  } | null
}

export type AppAction =
  | { type: 'SET_TOOL'; payload: ToolType }
  | { type: 'ADD_SHAPE'; payload: Shape }
  | { type: 'UPDATE_SHAPE'; payload: { id: string; updates: Partial<Shape> } }
  | { type: 'DELETE_SHAPE'; payload: string }
  | { type: 'DELETE_SHAPES'; payload: string[] }
  | { type: 'SET_SHAPES'; payload: Shape[] }
  | { type: 'SET_CANVAS'; payload: Partial<CanvasState> }
  | { type: 'SET_SELECTION'; payload: string[] }
  | { type: 'ADD_TO_SELECTION'; payload: string }
  | { type: 'REMOVE_FROM_SELECTION'; payload: string }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'SET_DRAGGING'; payload: boolean }
  | { type: 'SET_RESIZING'; payload: boolean }
  | { type: 'SET_ROTATING'; payload: boolean }
  | { type: 'SET_PANNING'; payload: boolean }
  | { type: 'SET_DRAG_START'; payload: { x: number; y: number } | null }
  | { type: 'SET_SELECTED_HANDLE'; payload: string | null }
  | { type: 'SET_PENCIL_POINTS'; payload: { x: number; y: number }[] }
  | { type: 'SET_BOX_SELECTION'; payload: AppState['boxSelection'] }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'SAVE_HISTORY' }
