import './Navbar.css'

function Navbar() {
  return (
    <nav className="navbar">
      <a href="#projects" className="navbar-link">Projects</a>
      <a href="#about" className="navbar-link navbar-link--center">About</a>
      <a href="#contact" className="navbar-link navbar-link--right">Contact</a>
    </nav>
  )
}

export default Navbar
