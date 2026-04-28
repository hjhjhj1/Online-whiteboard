export type ToolType = 
  | 'select' 
  | 'rectangle' 
  | 'circle' 
  | 'triangle' 
  | 'arrow' 
  | 'line' 
  | 'pencil' 
  | 'text'

export type ShapeType = 
  | 'rectangle' 
  | 'circle' 
  | 'triangle' 
  | 'arrow' 
  | 'line' 
  | 'pencil' 
  | 'text' 
  | 'group'

export interface Point {
  x: number
  y: number
}

export interface BaseShape {
  id: string
  type: ShapeType
  x: number
  y: number
  width: number
  height: number
  rotation: number
  fill: string
  stroke: string
  strokeWidth: number
  opacity: number
  locked: boolean
  hidden: boolean
  zIndex: number
  groupId?: string
  createdAt: number
  updatedAt: number
}

export interface RectangleShape extends BaseShape {
  type: 'rectangle'
}

export interface CircleShape extends BaseShape {
  type: 'circle'
}

export interface TriangleShape extends BaseShape {
  type: 'triangle'
}

export interface ArrowShape extends BaseShape {
  type: 'arrow'
}

export interface LineShape extends BaseShape {
  type: 'line'
  points: Point[]
}

export interface PencilShape extends BaseShape {
  type: 'pencil'
  points: Point[]
}

export interface TextShape extends BaseShape {
  type: 'text'
  text: string
  fontSize: number
  fontFamily: string
  fontWeight: string
  textAlign: 'left' | 'center' | 'right'
}

export interface GroupShape extends BaseShape {
  type: 'group'
  children: string[]
}

export type Shape = 
  | RectangleShape 
  | CircleShape 
  | TriangleShape 
  | ArrowShape 
  | LineShape 
  | PencilShape 
  | TextShape 
  | GroupShape

export interface CanvasState {
  offsetX: number
  offsetY: number
  zoom: number
}

export interface Selection {
  shapeIds: string[]
}

export interface HistoryState {
  past: Shape[][]
  future: Shape[][]
}

export interface TransformHandle {
  id: string
  position: 'nw' | 'n' | 'ne' | 'w' | 'e' | 'sw' | 's' | 'se' | 'rotate'
  x: number
  y: number
  cursor: string
}

export interface BoxSelection {
  startX: number
  startY: number
  currentX: number
  currentY: number
  active: boolean
}
