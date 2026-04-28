import type { Point, Shape, TransformHandle } from '../types'

export const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

export const distance = (p1: Point, p2: Point): number => {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2))
}

export const degToRad = (deg: number): number => {
  return (deg * Math.PI) / 180
}

export const radToDeg = (rad: number): number => {
  return (rad * 180) / Math.PI
}

export const rotatePoint = (point: Point, center: Point, angle: number): Point => {
  const rad = degToRad(angle)
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const dx = point.x - center.x
  const dy = point.y - center.y
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  }
}

export const getShapeCenter = (shape: Shape): Point => {
  return {
    x: shape.x + shape.width / 2,
    y: shape.y + shape.height / 2,
  }
}

export const getTransformHandles = (shape: Shape): TransformHandle[] => {
  const center = getShapeCenter(shape)
  const halfW = shape.width / 2
  const halfH = shape.height / 2
  
  const corners: Array<{ position: TransformHandle['position']; offsetX: number; offsetY: number; cursor: string }> = [
    { position: 'nw', offsetX: -halfW, offsetY: -halfH, cursor: 'nw-resize' },
    { position: 'n', offsetX: 0, offsetY: -halfH, cursor: 'n-resize' },
    { position: 'ne', offsetX: halfW, offsetY: -halfH, cursor: 'ne-resize' },
    { position: 'w', offsetX: -halfW, offsetY: 0, cursor: 'w-resize' },
    { position: 'e', offsetX: halfW, offsetY: 0, cursor: 'e-resize' },
    { position: 'sw', offsetX: -halfW, offsetY: halfH, cursor: 'sw-resize' },
    { position: 's', offsetX: 0, offsetY: halfH, cursor: 's-resize' },
    { position: 'se', offsetX: halfW, offsetY: halfH, cursor: 'se-resize' },
  ]
  
  const handles: TransformHandle[] = corners.map(c => {
    const handleCenter = { x: center.x + c.offsetX, y: center.y + c.offsetY }
    const rotated = rotatePoint(handleCenter, center, shape.rotation)
    return {
      id: c.position,
      position: c.position,
      x: rotated.x,
      y: rotated.y,
      cursor: c.cursor,
    }
  })
  
  const rotateHandleCenter = { x: center.x, y: center.y - halfH - 30 }
  const rotatedRotateHandle = rotatePoint(rotateHandleCenter, center, shape.rotation)
  handles.push({
    id: 'rotate',
    position: 'rotate',
    x: rotatedRotateHandle.x,
    y: rotatedRotateHandle.y,
    cursor: 'grab',
  })
  
  return handles
}

export const pointInRect = (point: Point, x: number, y: number, width: number, height: number): boolean => {
  return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height
}

export const pointInRotatedRect = (point: Point, shape: Shape): boolean => {
  const center = getShapeCenter(shape)
  const localPoint = rotatePoint(point, center, -shape.rotation)
  const halfW = shape.width / 2
  const halfH = shape.height / 2
  
  return (
    localPoint.x >= center.x - halfW &&
    localPoint.x <= center.x + halfW &&
    localPoint.y >= center.y - halfH &&
    localPoint.y <= center.y + halfH
  )
}

export const getBoundingBox = (shapes: Shape[]): { x: number; y: number; width: number; height: number } => {
  if (shapes.length === 0) return { x: 0, y: 0, width: 0, height: 0 }
  
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  
  shapes.forEach(shape => {
    minX = Math.min(minX, shape.x)
    minY = Math.min(minY, shape.y)
    maxX = Math.max(maxX, shape.x + shape.width)
    maxY = Math.max(maxY, shape.y + shape.height)
  })
  
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  }
}

export const screenToCanvas = (
  screenX: number, 
  screenY: number, 
  offsetX: number, 
  offsetY: number, 
  zoom: number
): Point => {
  return {
    x: (screenX - offsetX) / zoom,
    y: (screenY - offsetY) / zoom,
  }
}

export const canvasToScreen = (
  canvasX: number, 
  canvasY: number, 
  offsetX: number, 
  offsetY: number, 
  zoom: number
): Point => {
  return {
    x: canvasX * zoom + offsetX,
    y: canvasY * zoom + offsetY,
  }
}

export const boxOverlapsShape = (box: { x1: number; y1: number; x2: number; y2: number }, shape: Shape): boolean => {
  const boxX1 = Math.min(box.x1, box.x2)
  const boxY1 = Math.min(box.y1, box.y2)
  const boxX2 = Math.max(box.x1, box.x2)
  const boxY2 = Math.max(box.y1, box.y2)
  
  const shapeCenter = getShapeCenter(shape)
  const halfW = shape.width / 2
  const halfH = shape.height / 2
  
  const corners = [
    { x: shapeCenter.x - halfW, y: shapeCenter.y - halfH },
    { x: shapeCenter.x + halfW, y: shapeCenter.y - halfH },
    { x: shapeCenter.x + halfW, y: shapeCenter.y + halfH },
    { x: shapeCenter.x - halfW, y: shapeCenter.y + halfH },
  ].map(p => rotatePoint(p, shapeCenter, shape.rotation))
  
  for (const corner of corners) {
    if (corner.x >= boxX1 && corner.x <= boxX2 && corner.y >= boxY1 && corner.y <= boxY2) {
      return true
    }
  }
  
  return false
}
