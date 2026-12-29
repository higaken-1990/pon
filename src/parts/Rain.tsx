import { Thing, type ThingName } from './Thing'

const DROPS = Array.from({ length: 10 }, (_, index) => index)

/** やらかした品物が、上から降ってくる */
export const Rain = ({ thing }: { thing: ThingName }) => (
  <div className="rain" aria-hidden="true">
    {DROPS.map((drop) => (
      <Thing key={drop} name={thing} width={56} height={56} />
    ))}
  </div>
)
