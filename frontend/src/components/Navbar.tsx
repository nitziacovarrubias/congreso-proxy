import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from "react-router-dom";
import './Navbar.css'

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [pendingScroll, setPendingScroll] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();

  const closeMenu = () => setOpen(false);

  const scrollToSection = (id: string) => {
    if (id === "top") {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      window.history.replaceState(null, "", "/");
      return;
    }

    const section = document.getElementById(id);

    if (section) {
      section.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });

      window.history.replaceState(null, "", `#${id}`);
    }
  };

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    e.preventDefault();
    closeMenu();

    if (location.pathname !== "/") {
      setPendingScroll(id);
      navigate("/");
      return;
    }

    scrollToSection(id);
  };

  useEffect(() => {
    if (location.pathname === "/" && pendingScroll) {
      requestAnimationFrame(() => {
        scrollToSection(pendingScroll);
        setPendingScroll(null);
      });
    }
  }, [location.pathname, pendingScroll]);

  const goToRegistration = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    closeMenu();
    navigate("/registro");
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

  return (
    <nav className={`${scrolled ? 'scrolled' : ''} ${open ? 'is-open' : ''}`}>
      <div className="nav-inner">

        <div className="nav-left">
          <a
            href="#top"
            className="nav-logoLink"
            onClick={(e) => handleNavClick(e, "top")}
            aria-label="Ir al inicio"
          >
            <img src="/logo_navbar.png" alt="Proxy Logo" className="logo" />
          </a>
        </div>

        <div className="nav-center">
          <ul>
            <li><a href="#top" onClick={(e) => handleNavClick(e, "top")}>Inicio</a></li>
            <li><a href="#acerca-de" onClick={(e) => handleNavClick(e, "acerca-de")}>Acerca de</a></li>
            <li><a href="#conferencistas" onClick={(e) => handleNavClick(e, "conferencistas")}>Conferencistas</a></li>
            <li><a href="#paquetes" onClick={(e) => handleNavClick(e, "paquetes")}>Paquetes</a></li>
            <li><a href="#agenda" onClick={(e) => handleNavClick(e, "agenda")}>Programa</a></li>
            <li><a href="#contacto" onClick={(e) => handleNavClick(e, "contacto")}>Contacto</a></li>
          </ul>
        </div>

        <div className="nav-right">
          <a
            href="/registro"
            className="btn-register"
            onClick={goToRegistration}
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
          <li><a href="#top" onClick={(e) => handleNavClick(e, "top")}>Inicio</a></li>
          <li><a href="#acerca-de" onClick={(e) => handleNavClick(e, "acerca-de")}>Acerca de</a></li>
          <li><a href="#conferencistas" onClick={(e) => handleNavClick(e, "conferencistas")}>Conferencistas</a></li>
          <li><a href="#paquetes" onClick={(e) => handleNavClick(e, "paquetes")}>Paquetes</a></li>
          <li><a href="#agenda" onClick={(e) => handleNavClick(e, "agenda")}>Programa</a></li>
          <li><a href="#contacto" onClick={(e) => handleNavClick(e, "contacto")}>Contacto</a></li>
        </ul>

        <a
          href="/registro"
          className="btn-register btn-register--mobile"
          onClick={goToRegistration}
        >
          Registrarse
        </a>
      </div>
    </nav>
  );
};

export default Navbar;