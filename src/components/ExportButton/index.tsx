import React from 'react'
import { useAppContext } from '../../store'
import './ExportButton.css'

interface ExportButtonProps {}

export const ExportButton: React.FC<ExportButtonProps> = () => {
  const { state } = useAppContext()

  const handleExportPNG = () => {
    if (state.shapes.length === 0) {
      alert('画布为空，无法导出')
      return
    }

    const visibleShapes = state.shapes.filter(s => !s.hidden)
    if (visibleShapes.length === 0) {
      alert('没有可见的图形可导出')
      return
    }

    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity

    visibleShapes.forEach(shape => {
      if (shape.type === 'pencil' || shape.type === 'line') {
        const points = (shape as any).points || []
        points.forEach(p => {
          minX = Math.min(minX, p.x)
          minY = Math.min(minY, p.y)
          maxX = Math.max(maxX, p.x)
          maxY = Math.max(maxY, p.y)
        })
      } else {
        minX = Math.min(minX, shape.x)
        minY = Math.min(minY, shape.y)
        maxX = Math.max(maxX, shape.x + shape.width)
        maxY = Math.max(maxY, shape.y + shape.height)
      }
    })

    const padding = 20
    const offsetX = -minX + padding
    const offsetY = -minY + padding
    const width = maxX - minX + padding * 2
    const height = maxY - minY + padding * 2

    const renderShapeToSVG = (shape: any): string => {
      if (shape.hidden) return ''

      const opacity = shape.opacity / 100
      const strokeWidth = shape.strokeWidth
      const transform = `translate(${shape.x + offsetX}px, ${shape.y + offsetY}px) rotate(${shape.rotation}deg)`

      switch (shape.type) {
        case 'rectangle':
          return `<rect x="0" y="0" width="${shape.width}" height="${shape.height}" fill="${shape.fill}" stroke="${shape.stroke}" stroke-width="${strokeWidth}" opacity="${opacity}" transform="${transform}"/>`

        case 'circle':
          return `<ellipse cx="${shape.width / 2}" cy="${shape.height / 2}" rx="${shape.width / 2}" ry="${shape.height / 2}" fill="${shape.fill}" stroke="${shape.stroke}" stroke-width="${strokeWidth}" opacity="${opacity}" transform="${transform}"/>`

        case 'triangle':
          const trianglePath = `M ${shape.width / 2} 0 L ${shape.width} ${shape.height} L 0 ${shape.height} Z`
          return `<path d="${trianglePath}" fill="${shape.fill}" stroke="${shape.stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round" opacity="${opacity}" transform="${transform}"/>`

        case 'arrow':
          const arrowPath = `M 0 ${shape.height / 2} L ${shape.width - shape.height} ${shape.height / 2} M ${shape.width - shape.height} ${shape.height / 2} L ${shape.width - shape.height / 2} 0 M ${shape.width - shape.height} ${shape.height / 2} L ${shape.width - shape.height / 2} ${shape.height} M ${shape.width - shape.height} ${shape.height / 2} L ${shape.width} ${shape.height / 2}`
          return `<path d="${arrowPath}" fill="none" stroke="${shape.stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}" transform="${transform}"/>`

        case 'line':
        case 'pencil':
          const points = shape.points || []
          if (points.length < 2) return ''
          const pathData = points.map((p: any, i: number) => 
            `${i === 0 ? 'M' : 'L'} ${p.x + offsetX} ${p.y + offsetY}`
          ).join(' ')
          return `<path d="${pathData}" fill="none" stroke="${shape.stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`

        case 'text':
          return `<text x="${offsetX}" y="${offsetY + shape.fontSize}" font-size="${shape.fontSize}" font-family="${shape.fontFamily}" font-weight="${shape.fontWeight}" fill="${shape.fill}" text-anchor="${shape.textAlign}" opacity="${opacity}">${shape.text}</text>`

        default:
          return ''
      }
    }

    const svgContent = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
        <rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff"/>
        ${visibleShapes.map(renderShapeToSVG).join('')}
      </svg>
    `

    const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent)}`
    
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const scale = 2
      canvas.width = width * scale
      canvas.height = height * scale
      
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        alert('导出失败：无法创建画布上下文')
        return
      }
      
      ctx.scale(scale, scale)
      ctx.drawImage(img, 0, 0)
      
      const pngDataUrl = canvas.toDataURL('image/png')
      
      const link = document.createElement('a')
      link.download = `whiteboard-export-${Date.now()}.png`
      link.href = pngDataUrl
      link.click()
    }
    
    img.onerror = () => {
      alert('导出失败：无法加载图像')
    }
    
    img.src = svgDataUrl
  }

  return (
    <button 
      className="export-button"
      onClick={handleExportPNG}
      title="导出 PNG 图片"
    >
      <span className="export-icon">📥</span>
      <span className="export-label">导出 PNG</span>
    </button>
  )
}
