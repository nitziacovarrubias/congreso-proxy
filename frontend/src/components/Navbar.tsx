import './Navbar.css'

const Navbar = () => {
  return (
    <nav>
      <img src="/logo.png" alt="Proxy Logo" className="logo"/>
      <ul>
        <li>
          <a href="#">Inicio</a>
        </li>
        <li>
          <a href="#about">Acerca de</a>
        </li>
        <li>
          <a href="#">Paquetes</a>
        </li>
        <li>
          <a href="#">Conferencistas</a>
        </li>
        <li>
          <a href="#">Reservaciones</a>
        </li>
        <li>
          <a href="#">Contacto</a>
        </li>
      </ul>
    </nav>
  );
}

export default Navbar;