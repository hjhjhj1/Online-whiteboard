import { AppProvider } from './store'
import { Canvas, Toolbar, PropertiesPanel, LayerPanel, ExportButton } from './components'
import './App.css'

function App() {
  return (
    <AppProvider>
      <div className="app-container">
        <Toolbar />
        <div className="main-content">
          <LayerPanel />
          <div className="canvas-wrapper">
            <div className="canvas-header">
              <div className="canvas-title">在线画板</div>
              <div className="canvas-actions">
                <ExportButton />
              </div>
            </div>
            <Canvas />
          </div>
          <PropertiesPanel />
        </div>
      </div>
    </AppProvider>
  )
}

export default App
