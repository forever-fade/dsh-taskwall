/** Inline SVG icons; all use `currentColor` so host theme tokens apply. */

import * as React from 'react'

export interface IconProps {
  size?: number
}

function svg(props: React.SVGProps<SVGSVGElement> & { size?: number }): React.ReactElement {
  const { size = 16, children, ...rest } = props
  return React.createElement('svg', {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    ...rest,
  }, children)
}

export function TaskWallIcon({ size = 20 }: IconProps): React.ReactElement {
  return svg({
    size,
    children: [
      React.createElement('rect', { key: 'note', x: 2.5, y: 2.5, width: 11, height: 11, rx: 2.5 }),
      React.createElement('path', { key: 'corner', d: 'M9.5 2.5v3h3' }),
      React.createElement('path', { key: 'lines', d: 'M5 8h4M5 10.5h2.5' }),
    ],
  })
}

export function SearchIcon({ size = 15 }: IconProps): React.ReactElement {
  return svg({
    size,
    children: [
      React.createElement('circle', { key: 'c', cx: 7, cy: 7, r: 4.5 }),
      React.createElement('path', { key: 'l', d: 'M10.5 10.5 14 14' }),
    ],
  })
}

export function PlusIcon({ size = 22 }: IconProps): React.ReactElement {
  return svg({ size, children: React.createElement('path', { d: 'M8 3v10M3 8h10' }) })
}

export function TrashIcon({ size = 14 }: IconProps): React.ReactElement {
  return svg({
    size,
    children: [
      React.createElement('path', { key: 'lid', d: 'M2.5 4.5h11M6 2.5h4' }),
      React.createElement('path', { key: 'body', d: 'M4 4.5l.7 8a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9l.7-8' }),
    ],
  })
}

export function ArchiveIcon({ size = 14 }: IconProps): React.ReactElement {
  return svg({
    size,
    children: [
      React.createElement('rect', { key: 'box', x: 2.5, y: 3.5, width: 11, height: 3.5, rx: 1 }),
      React.createElement('path', { key: 'body', d: 'M3.5 7v4.5a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V7' }),
      React.createElement('path', { key: 'slot', d: 'M6.5 9.5h3' }),
    ],
  })
}

export function RestoreIcon({ size = 14 }: IconProps): React.ReactElement {
  return svg({
    size,
    children: [
      React.createElement('path', { key: 'box', d: 'M2.5 7.5v4a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5v-4' }),
      React.createElement('path', { key: 'arrow', d: 'M8 2.5v7M5.5 7 8 9.5 10.5 7' }),
    ],
  })
}

export function WallIcon({ size = 14 }: IconProps): React.ReactElement {
  return svg({
    size,
    children: [
      React.createElement('rect', { key: 'a', x: 2.5, y: 3, width: 4.5, height: 4.5, rx: 1 }),
      React.createElement('rect', { key: 'b', x: 9, y: 3, width: 4.5, height: 4.5, rx: 1 }),
      React.createElement('rect', { key: 'c', x: 2.5, y: 9, width: 4.5, height: 4.5, rx: 1 }),
      React.createElement('rect', { key: 'd', x: 9, y: 9, width: 4.5, height: 4.5, rx: 1 }),
    ],
  })
}

export function GanttIcon({ size = 14 }: IconProps): React.ReactElement {
  return svg({
    size,
    children: [
      React.createElement('path', { key: 'a', d: 'M2.5 4.5h6M2.5 8h9M2.5 11.5h4' }),
    ],
  })
}
