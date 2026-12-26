// Drawn icons, one stroke weight. Decorative: the button around them carries the label.
const D = {
  hint: 'M8.5 14.2a6 6 0 1 1 7 0c-.8.6-1 1.2-1 2.3h-5c0-1.1-.200-1.7-1-2.3ZM10 20h4',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 9.3a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4Z',
  sound: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11',
  mute: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM16 9.5l5 5M21 9.5l-5 5',
  nest: 'M2.5 13.5h19c-.5 4-3.5 6.5-9.5 6.5s-9-2.5-9.5-6.5ZM5.5 13.5c-.6-4 .8-7.5 3-7.5 2 0 3.2 2.5 3.2 5.5M12.3 13.5c-.8-5.5 1-9.5 3.2-9.5s4 4.5 3.2 9.5M7 17h5M14 16.5h3',
  today: 'M4 6h16v14.5H4ZM4 10h16M8.5 3.5V7M15.5 3.5V7M10 13.6c.3-2 4-1.9 4 .2 0 1.5-2 1.5-2 2.7M12 18.3v.1',
  back: 'M9 5l7 7-7 7',
  next: 'M15 5l-7 7 7 7',
  delete: 'M9 6h11v12H9l-6-6ZM12.5 9.5l4.5 5M17 9.5l-4.5 5',
  check: 'M4.5 12.5l5 5L19.5 7',
  cross: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  share: 'M12 15V4M8 7.5 12 3.5l4 4M5 12v8h14v-8',
  again: 'M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 3.5v4.5H15',
  ltr: 'M4 12h15M14 7l5 5-5 5',
  gift: 'M4 10h16v10H4ZM3 6.5h18V10H3ZM12 6.5V20M12 6.5C9 6.5 7.5 5 8.5 3.5S12 4 12 6.5ZM12 6.5c3 0 4.5-1.5 3.5-3S12 4 12 6.5Z',
};
export function Icon({ id, size = 24 }) {
  return (
    <svg class="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={D[id]} />
    </svg>
  );
}
// Level as a little ladder: one, two or three rungs filled.
export function LevelMark({ level, label }) {
  return (
    <span class="level" role="img" aria-label={label}>
      <svg width="20" height="24" viewBox="0 0 20 24" aria-hidden="true">
        <path d="M4 2v20M16 2v20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
        {[18, 12, 6].map((y, i) => <path key={y} d={`M4 ${y}h12`} stroke="currentColor" stroke-width={i < level ? 4 : 1.8} opacity={i < level ? 1 : 0.4} />)}
      </svg>
    </span>
  );
}
