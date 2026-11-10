import Dither from '../components/Dither'
import Projects from './Projects.jsx'
import './Home.css'

function Home() {
  return (
    <>
      <main className="home">
        <div className="home-background">
          <Dither
            waveColor={[0.2, 0.2, 0.9]}
            enableMouseInteraction={false}
            disableAnimation={false}
            mouseRadius={0.3}
            colorNum={4}
            waveAmplitude={0.1}
            waveFrequency={0.1}
            waveSpeed={0.1}
          />
        </div>

        <h1 className="home-name">
          Joel
          <br />
          Godinez
        </h1>

        <p className="home-tagline">Building modern web experiences.</p>

        <p className="home-description">
          Apprentice software developer at the swiss post.
          <br />
          Passionate about web development, clean code, and crafting beautiful
          user experiences.
        </p>
      </main>

      <Projects />
    </>
  )
}

export default Home
