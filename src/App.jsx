import MainContainer from './components/MainContainer'
import CustomCursor from './components/CustomCursor'
import './App.css'
import './components/CustomCursor.css'

function App() {
  return (
    <>
      <CustomCursor />
      <MainContainer>
        {/* Contenido del portfolio irá aquí */}
      </MainContainer>
    </>
  )
}

export default App
