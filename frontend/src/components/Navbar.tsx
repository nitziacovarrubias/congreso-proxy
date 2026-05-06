import { useEffect, useState } from 'react'
import { useNavigate } from "react-router-dom";
import './Navbar.css'

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const goToPortal = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    closeMenu();
    navigate("/portal/login");
  };

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > window.innerHeight * 0.8);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);

    if (open) document.body.classList.add('nav-lock');
    else document.body.classList.remove('nav-lock');

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.classList.remove('nav-lock');
    };
  }, [open]);

  const closeMenu = () => setOpen(false);

  return (
    <nav className={`${scrolled ? 'scrolled' : ''} ${open ? 'is-open' : ''}`}>
      <div className="nav-inner">

        <div className="nav-left">
          <a href="#top" className="nav-logoLink" onClick={closeMenu} aria-label="Ir al inicio">
            <img src="/logo.png" alt="Proxy Logo" className="logo" />
          </a>
        </div>

        <div className="nav-center">
          <ul>
            <li><a href="#top">Inicio</a></li>
            <li><a href="#acerca-de">Acerca de</a></li>
            <li><a href="#conferencistas">Conferencistas</a></li>
            <li><a href="#paquetes">Paquetes</a></li>
            <li><a href="#agenda">Programa</a></li>
            <li><a href="#contacto">Contacto</a></li>
          </ul>
        </div>

        <div className="nav-right">
          <a
            href="/portal/login"
            className="btn-register"
            onClick={goToPortal}
          >
            Registrarse
          </a>

          <button
            type="button"
            className="nav-toggle"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={open}
            aria-controls="nav-mobile-panel"
            onClick={() => setOpen(v => !v)}
          >
            <span className="nav-toggle__icon" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>

      <button
        className="nav-overlay"
        aria-hidden={!open}
        tabIndex={open ? 0 : -1}
        onClick={closeMenu}
      />

      <div id="nav-mobile-panel" className="nav-mobile" aria-hidden={!open}>
        <ul>
          <li><a href="#top" onClick={closeMenu}>Inicio</a></li>
          <li><a href="#about" onClick={closeMenu}>Acerca de</a></li>
          <li><a href="#conferencistas" onClick={closeMenu}>Conferencistas</a></li>
          <li><a href="#paquetes" onClick={closeMenu}>Paquetes</a></li>
          <li><a href="#agenda" onClick={closeMenu}>Programa</a></li>
          <li><a href="#contacto" onClick={closeMenu}>Contacto</a></li>
        </ul>

        <a href="#registro" className="btn-register btn-register--mobile" onClick={closeMenu}>
          Registrarse
        </a>
      </div>
    </nav>
  );
};

export default Navbar;
