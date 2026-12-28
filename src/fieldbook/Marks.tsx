import { lessons, type Lesson } from './lessons';

export function Plate({item}: {item: Lesson}) {
  const n = lessons.indexOf(item);
  return <div className={'specimen drawing-' + item.slug} aria-hidden="true"
    style={{backgroundPosition: (n % 3 * 50) + '% ' + (n > 2 ? '100%' : '0%')}}/>;
}

export function Spark() {
  return <svg aria-hidden="true" className="spark" viewBox="0 0 32 32">
    <path d="M16 0Q18 14 32 16Q18 18 16 32Q14 18 0 16Q14 14 16 0Z" fill="currentColor"/>
    <path d="m5 5 22 22M5 27 27 5" fill="none" stroke="currentColor" strokeWidth="1.2"/>
  </svg>;
}

export function Shards() {
  return <div className="shards" aria-hidden="true">
    <i/><i/><i/><i/><i/><i/><i/><i/>
  </div>;
}

export function Rule() {
  return <div className="engraved margin" aria-hidden="true">
    <svg width="106" height="26" viewBox="0 0 106 26" fill="none" stroke="currentColor">
      <g id="flourish">
        <path d="M0 13H44C26 -5 17 22 38 17Q42 16 47 13Q37 4 33 5C26 6 26 13 33 11 M21 13Q29 23 40 21"/>
        <path d="M9 13L14 10L19 13L14 16Z" fill="currentColor"/>
      </g>
      <use href="#flourish" transform="translate(106 0) scale(-1 1)"/>
      <path d="M53 2Q54 12 61 13Q54 14 53 24Q52 14 45 13Q52 12 53 2Z" fill="currentColor"/>
    </svg>
  </div>;
}

export function Underline() {
  return <svg className="underline" aria-hidden="true" viewBox="0 0 460 30" preserveAspectRatio="none">
    <path d="M5 20C130 4 353 1 455 17M60 24Q232 5 398 18" />
  </svg>;
}
