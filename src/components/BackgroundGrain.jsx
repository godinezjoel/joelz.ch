import './BackgroundGrain.css'

/**
 * Animated paper grain across the cream background. The cursor effect is
 * the <GrainTrail> spray canvas inside the hero and footer.
 */
export default function BackgroundGrain() {
  return (
    <div className="bg-grain" aria-hidden="true">
      <div className="bg-grain__layer bg-grain__base" />
    </div>
  )
}
