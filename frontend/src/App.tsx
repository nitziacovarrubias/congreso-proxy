import './App.css';
import Navbar from './components/Navbar.tsx';
import Home from './pages/Home.tsx';
import AboutUs from './pages/AboutUs.tsx';
import Packages from './pages/Packages.tsx';
import Speakers from './pages/Speakers.tsx';
import Agenda from './pages/Agenda.tsx';
import Sponsors from './pages/Sponsors.tsx';
import Gallery from './pages/Gallery.tsx';
import Location from './pages/Location.tsx'
import Faq from './pages/Faq.tsx'
import Contact from './pages/Contact.tsx'

const App = () => {
  return (
    <>
      <Navbar />
      <Home />
      <AboutUs />
      <Gallery />
      <Speakers />
      <Packages />
      <Agenda />
      <Location />
      <Sponsors />
      <Faq />
      <Contact />
    </>
  )
}

export default App;
