import React, { useMemo } from 'react'
import type { Shape } from '../../types'
import { useAppContext } from '../../store'
import './PropertiesPanel.css'

interface PropertiesPanelProps {}

interface ColorPickerProps {
  label: string
  value: string
  onChange: (value: string) => void
}

const ColorPicker: React.FC<ColorPickerProps> = ({ label, value, onChange }) => {
  return (
    <div className="property-row">
      <label className="property-label">{label}</label>
      <div className="color-input-wrapper">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="color-picker"
        />
        <span className="color-value">{value}</span>
      </div>
    </div>
  )
}

interface NumberInputProps {
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
}

const NumberInput: React.FC<NumberInputProps> = ({ label, value, min = 0, max = 100, step = 1, onChange }) => {
  return (
    <div className="property-row">
      <label className="property-label">{label}</label>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
        className="number-input"
      />
    </div>
  )
}

interface SliderInputProps {
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
}

const SliderInput: React.FC<SliderInputProps> = ({ label, value, min = 0, max = 100, step = 1, onChange }) => {
  return (
    <div className="property-row">
      <label className="property-label">{label}</label>
      <div className="slider-wrapper">
        <input
          type="range"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(Number(e.target.value))}
          className="slider-input"
        />
        <span className="slider-value">{value}</span>
      </div>
    </div>
  )
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = () => {
  const { state, dispatch } = useAppContext()
  
  const selectedShapes = useMemo(() => {
    return state.shapes.filter(shape => 
      state.selection.shapeIds.includes(shape.id) && !shape.hidden
    )
  }, [state.shapes, state.selection.shapeIds])

  const commonProperties = useMemo(() => {
    if (selectedShapes.length === 0) return null
    if (selectedShapes.length === 1) return selectedShapes[0]
    
    const first = selectedShapes[0]
    const allSameFill = selectedShapes.every(s => s.fill === first.fill)
    const allSameStroke = selectedShapes.every(s => s.stroke === first.stroke)
    const allSameStrokeWidth = selectedShapes.every(s => s.strokeWidth === first.strokeWidth)
    const allSameOpacity = selectedShapes.every(s => s.opacity === first.opacity)
    
    return {
      fill: allSameFill ? first.fill : '#808080',
      stroke: allSameStroke ? first.stroke : '#808080',
      strokeWidth: allSameStrokeWidth ? first.strokeWidth : 2,
      opacity: allSameOpacity ? first.opacity : 100,
    }
  }, [selectedShapes])

  const updateSelectedShapes = (updates: Partial<Shape>) => {
    dispatch({ type: 'SAVE_HISTORY' })
    state.selection.shapeIds.forEach(id => {
      dispatch({ type: 'UPDATE_SHAPE', payload: { id, updates } })
    })
  }

  const isSingleTextShape = selectedShapes.length === 1 && selectedShapes[0].type === 'text'
  const singleTextShape = isSingleTextShape ? selectedShapes[0] as any : null

  if (selectedShapes.length === 0) {
    return (
      <div className="properties-panel">
        <div className="properties-header">
          <h3>属性面板</h3>
        </div>
        <div className="properties-empty">
          <p>选择一个或多个图形</p>
          <p>来编辑其属性</p>
        </div>
      </div>
    )
  }

  return (
    <div className="properties-panel">
      <div className="properties-header">
        <h3>属性面板</h3>
        <span className="selection-count">
          已选择 {selectedShapes.length} 个对象
        </span>
      </div>

      <div className="properties-section">
        <div className="section-title">外观</div>
        
        <ColorPicker
          label="填充颜色"
          value={commonProperties?.fill || '#ffffff'}
          onChange={(value) => updateSelectedShapes({ fill: value })}
        />
        
        <ColorPicker
          label="描边颜色"
          value={commonProperties?.stroke || '#000000'}
          onChange={(value) => updateSelectedShapes({ stroke: value })}
        />
        
        <NumberInput
          label="描边粗细"
          value={commonProperties?.strokeWidth || 2}
          min={0}
          max={50}
          onChange={(value) => updateSelectedShapes({ strokeWidth: value })}
        />
        
        <SliderInput
          label="不透明度"
          value={commonProperties?.opacity || 100}
          min={0}
          max={100}
          onChange={(value) => updateSelectedShapes({ opacity: value })}
        />
      </div>

      {isSingleTextShape && singleTextShape && (
        <div className="properties-section">
          <div className="section-title">文字</div>
          
          <div className="property-row">
            <label className="property-label">文字内容</label>
            <textarea
              value={singleTextShape.text}
              onChange={(e) => updateSelectedShapes({ text: e.target.value })}
              className="text-input"
              rows={3}
            />
          </div>
          
          <NumberInput
            label="字体大小"
            value={singleTextShape.fontSize}
            min={8}
            max={200}
            onChange={(value) => updateSelectedShapes({ fontSize: value })}
          />
          
          <div className="property-row">
            <label className="property-label">字体</label>
            <select
              value={singleTextShape.fontFamily}
              onChange={(e) => updateSelectedShapes({ fontFamily: e.target.value })}
              className="select-input"
            >
              <option value="Arial">Arial</option>
              <option value="Times New Roman">Times New Roman</option>
              <option value="Georgia">Georgia</option>
              <option value="Courier New">Courier New</option>
              <option value="Verdana">Verdana</option>
            </select>
          </div>
          
          <div className="property-row">
            <label className="property-label">粗细</label>
            <select
              value={singleTextShape.fontWeight}
              onChange={(e) => updateSelectedShapes({ fontWeight: e.target.value })}
              className="select-input"
            >
              <option value="normal">正常</option>
              <option value="bold">粗体</option>
            </select>
          </div>
          
          <div className="property-row">
            <label className="property-label">对齐</label>
            <div className="text-align-buttons">
              <button
                className={`align-btn ${singleTextShape.textAlign === 'left' ? 'active' : ''}`}
                onClick={() => updateSelectedShapes({ textAlign: 'left' })}
              >
                左
              </button>
              <button
                className={`align-btn ${singleTextShape.textAlign === 'center' ? 'active' : ''}`}
                onClick={() => updateSelectedShapes({ textAlign: 'center' })}
              >
                中
              </button>
              <button
                className={`align-btn ${singleTextShape.textAlign === 'right' ? 'active' : ''}`}
                onClick={() => updateSelectedShapes({ textAlign: 'right' })}
              >
                右
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedShapes.length === 1 && (
        <div className="properties-section">
          <div className="section-title">变换</div>
          
          <NumberInput
            label="旋转角度"
            value={selectedShapes[0].rotation}
            min={-180}
            max={180}
            onChange={(value) => {
              dispatch({ type: 'SAVE_HISTORY' })
              dispatch({ 
                type: 'UPDATE_SHAPE', 
                payload: { id: selectedShapes[0].id, updates: { rotation: value } } 
              })
            }}
          />
        </div>
      )}
    </div>
  )
}
