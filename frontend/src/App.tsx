import './App.css';
import Header from './components/Header.tsx';
import Home from './pages/Home.tsx';
import Section from './components/Section.tsx';
import AboutUs from './pages/AboutUs.tsx';

const App = () => {
  return (
    <>
      <Header />
      <Home />
      <Section id={'about'}>
        <AboutUs />
      </Section>
    </>
  )
}

export default App;