import './App.css';
import Navbar from './components/Navbar.tsx';
import Home from './pages/Home.tsx';
import AboutUs from './pages/AboutUs/AboutUs.tsx';

const App = () => {
  return (
    <>
      <Navbar />
      <Home />
      <AboutUs />
    </>
  )
}

export default App;