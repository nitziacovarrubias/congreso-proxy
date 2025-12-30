import { useEffect, useState } from 'react'
import './Navbar.css'

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > window.innerHeight * 0.8);
    };

    window.addEventListener('scroll', onScroll);
    onScroll();

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav className={scrolled ? 'scrolled' : ''}>
      <div className="nav-inner">

        <div className="nav-left">
          <img src="/logo.png" alt="Proxy Logo" className="logo" />
        </div>

        <div className="nav-center">
          <ul>
            <li><a href="#top">Inicio</a></li>
            <li><a href="#about">Acerca de</a></li>
            <li><a href="#paquetes">Paquetes</a></li>
            <li><a href="#conferencistas">Conferencistas</a></li>
            <li><a href="#reservaciones">Reservaciones</a></li>
            <li><a href="#contacto">Contacto</a></li>
          </ul>
        </div>

        <div className="nav-right">
          <a href="#registro" className="btn-register">Registrarse</a>
        </div>

      </div>
    </nav>
  );
};

export default Navbar;
