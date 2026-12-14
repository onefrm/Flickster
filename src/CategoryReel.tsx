import type { CSSProperties } from 'react'
import { categories } from '../shared/game'

export const reelDuration = 2100

interface Props {
  rotation: number
  duration: number
  selected?: number
}

// Replace the reel artwork here while keeping the rotation and pocket positions.
export default function CategoryReel({ rotation, duration, selected }: Props) {
  const reelStyle = { transform: `rotate(${rotation}deg)`, transitionDuration: `${duration}ms` }
  return <div className="reel-stage" role="img" aria-label="Cinema reel with five category pockets">
    <span className="reel-pointer" aria-hidden="true" />
    <div className="category-reel" style={reelStyle} aria-hidden="true">
      <div className="reel-hub" />
      {categories.map((category, index) => {
        const angle = index * Math.PI * 2 / categories.length
        const style = {
          '--pocket-color': category.color,
          left: `${50 + 30 * Math.sin(angle)}%`,
          top: `${50 - 30 * Math.cos(angle)}%`,
        } as CSSProperties
        return <div key={category.id} className={'reel-pocket' + (selected === index ? ' selected' : '')} style={style}>
          <span style={{ transform: `rotate(${-rotation}deg)`, transitionDuration: `${duration}ms` }}>{category.pocket}</span>
        </div>
      })}
    </div>
  </div>
}
