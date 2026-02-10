import MainContainer from './components/MainContainer'
import CustomCursor from './components/CustomCursor'
import './App.css'
import './components/CustomCursor.css'

function App() {
  return (
    <>
      <div className="reveal-container"></div>
      <CustomCursor />
      <MainContainer>
        {/* Contenido del portfolio irá aquí */}
      </MainContainer>
      <div className="prueba-text">
        <span className="text-part-1">ALEJANDRO.</span>
        <span className="text-part-2">UX</span>
      </div>
    </>
  )
}

export default App
