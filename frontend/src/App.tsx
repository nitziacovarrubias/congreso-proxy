import './App.css';
import Navbar from './components/Navbar.tsx';
import Home from './pages/Home.tsx';
import AboutUs from './pages/AboutUs.tsx';
import Packages from './pages/Packages.tsx';
import Speakers from './pages/Speakers.tsx';
import Agenda from './pages/Agenda.tsx';
import Sponsors from './pages/Sponsors.tsx';

const App = () => {
  return (
    <>
      <Navbar />
      <Home />
      <AboutUs />
      <Packages />
      <Speakers />
      <Agenda />
      <Sponsors />
    </>
  )
}

export default App;