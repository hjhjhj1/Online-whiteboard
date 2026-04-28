import type { AppState, AppAction } from './types'
import type { HistoryState } from '../types'

const createInitialState = (): AppState => ({
  shapes: [],
  canvas: {
    offsetX: 0,
    offsetY: 0,
    zoom: 1,
  },
  selection: {
    shapeIds: [],
  },
  currentTool: 'select',
  isDragging: false,
  isResizing: false,
  isRotating: false,
  isPanning: false,
  dragStart: null,
  selectedHandle: null,
  pencilPoints: [],
  boxSelection: null,
})

export const initialState = createInitialState()

export const history: HistoryState = {
  past: [],
  future: [],
}

export const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'SET_TOOL':
      return { ...state, currentTool: action.payload }

    case 'ADD_SHAPE':
      return {
        ...state,
        shapes: [...state.shapes, action.payload],
      }

    case 'UPDATE_SHAPE':
      return {
        ...state,
        shapes: state.shapes.map(shape =>
          shape.id === action.payload.id
            ? { ...shape, ...action.payload.updates, updatedAt: Date.now() }
            : shape
        ),
      }

    case 'DELETE_SHAPE':
      return {
        ...state,
        shapes: state.shapes.filter(shape => shape.id !== action.payload),
        selection: {
          ...state.selection,
          shapeIds: state.selection.shapeIds.filter(id => id !== action.payload),
        },
      }

    case 'DELETE_SHAPES':
      return {
        ...state,
        shapes: state.shapes.filter(shape => !action.payload.includes(shape.id)),
        selection: {
          ...state.selection,
          shapeIds: state.selection.shapeIds.filter(id => !action.payload.includes(id)),
        },
      }

    case 'SET_SHAPES':
      return { ...state, shapes: action.payload }

    case 'SET_CANVAS':
      return {
        ...state,
        canvas: { ...state.canvas, ...action.payload },
      }

    case 'SET_SELECTION':
      return {
        ...state,
        selection: { ...state.selection, shapeIds: action.payload },
      }

    case 'ADD_TO_SELECTION':
      if (state.selection.shapeIds.includes(action.payload)) return state
      return {
        ...state,
        selection: {
          ...state.selection,
          shapeIds: [...state.selection.shapeIds, action.payload],
        },
      }

    case 'REMOVE_FROM_SELECTION':
      return {
        ...state,
        selection: {
          ...state.selection,
          shapeIds: state.selection.shapeIds.filter(id => id !== action.payload),
        },
      }

    case 'CLEAR_SELECTION':
      return {
        ...state,
        selection: { ...state.selection, shapeIds: [] },
      }

    case 'SET_DRAGGING':
      return { ...state, isDragging: action.payload }

    case 'SET_RESIZING':
      return { ...state, isResizing: action.payload }

    case 'SET_ROTATING':
      return { ...state, isRotating: action.payload }

    case 'SET_PANNING':
      return { ...state, isPanning: action.payload }

    case 'SET_DRAG_START':
      return { ...state, dragStart: action.payload }

    case 'SET_SELECTED_HANDLE':
      return { ...state, selectedHandle: action.payload }

    case 'SET_PENCIL_POINTS':
      return { ...state, pencilPoints: action.payload }

    case 'SET_BOX_SELECTION':
      return { ...state, boxSelection: action.payload }

    case 'SAVE_HISTORY':
      history.past.push(JSON.parse(JSON.stringify(state.shapes)))
      history.future = []
      return state

    case 'UNDO':
      if (history.past.length === 0) return state
      const pastShapes = history.past.pop()!
      history.future.push(JSON.parse(JSON.stringify(state.shapes)))
      return { ...state, shapes: pastShapes, selection: { shapeIds: [] } }

    case 'REDO':
      if (history.future.length === 0) return state
      const futureShapes = history.future.pop()!
      history.past.push(JSON.parse(JSON.stringify(state.shapes)))
      return { ...state, shapes: futureShapes, selection: { shapeIds: [] } }

    default:
      return state
  }
}
