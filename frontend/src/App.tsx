import './App.css';
import Navbar from './components/Navbar.tsx';
import Home from './pages/Home.tsx';
import AboutUs from './pages/AboutUs/AboutUs.tsx';
import Packages from './pages/Packages/Packages.tsx';
import Speakers from './pages/Speakers/Speakers.tsx';

const App = () => {
  return (
    <>
      <Navbar />
      <Home />
      <AboutUs />
      <Packages />
      <Speakers />
    </>
  )
}

export default App;