import { useState } from 'react';
import { ArrowUpRight, Minus, Plus, RotateCcw } from 'lucide-react';
import { computeArchimedes } from '../physics/archimedesPhysics';
import { lessons, openLab, readTheory, writeNote } from './lessons';
import { Plate, Spark } from './Marks';
import { useLabNote } from './useLabNote';

const crystal=lessons[0];
const previews = [
  { label:'3D experiments', copy:'Turn a crystal to see how the ions line up. In the full lab, add heat and watch the pattern change.', link:'Open the 3D lab', href:openLab(crystal) },
  { label:'Illustrated theory', copy:'Why does salt form crystals while glass stays disordered? Read a short lesson, then try its challenge.', link:'Read the lesson', href:readTheory(crystal) },
  { label:'Practice questions', copy:'Make a prediction and check your reasoning. The full quiz has one question for each experiment.', link:'Take the quiz', href:'/practice' },
  { label:'Your notebook', copy:'Jot down what you notice. Your notes stay in this browser, and you can download them by topic.', link:'Open notebook', href:writeNote(crystal) },
];

function Lattice(){
  const [angle,setAngle]=useState(28);
  const theta=angle*Math.PI/180;
  const atoms=Array.from({length:27},(_,i)=>{
    const x=i%3-1, y=Math.floor(i/3)%3-1, z=Math.floor(i/9)-1;
    const depth=z*Math.cos(theta)-x*Math.sin(theta);
    return {
      i, x:220+74*(x*Math.cos(theta)+z*Math.sin(theta)), y:150+72*y+26*depth, z:depth-y*.35,
      amber:i%2===0, edges:[x<1?1:0,y<1?3:0,z<1?9:0].filter(Boolean)
    };
  });
  return <div className="crystal-demo">
    <svg viewBox="0 0 440 300" role="img" aria-label="A rotating model of a cubic salt crystal">
      <defs>
        <radialGradient id="gold-ion" cx=".28" cy=".23" r=".72">
          <stop stopColor="#FFF4D2"/><stop offset=".65" stopColor="#FFC15C"/><stop offset="1" stopColor="#EE7022"/>
        </radialGradient>
        <radialGradient id="brown-ion" cx=".25" cy=".25" r=".7">
          <stop stopColor="#FFF4D2"/><stop offset=".55" stopColor="#bd6b36"/><stop offset="1" stopColor="#5B1A03"/>
        </radialGradient>
        <pattern id="hatching" width="3.1" height="3.1" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <path d="M0 0V3.1" stroke="currentColor" strokeWidth="1.15"/>
        </pattern>
      </defs>
      <g stroke="currentColor" fill="none">
        <circle cx="220" cy="150" r="144" strokeOpacity=".27" strokeWidth=".8" strokeDasharray="2 4"/>
        <ellipse cx="220" cy="151" rx="182" ry="54" strokeOpacity=".38" strokeDasharray="6 4"/>
        <path d="M220 0V300M19 150H421" strokeOpacity=".28" strokeWidth=".8"/>
        <path d="M33 150l8 -4v8zM407 150l-8 -4v8z" fill="currentColor"/>
      </g>
      {atoms.map(a=>a.edges.map(n=><line key={a.i+'-'+n} x1={a.x} y1={a.y} x2={atoms[a.i+n].x} y2={atoms[a.i+n].y} stroke="currentColor" strokeWidth="1.6" opacity=".8"/>))}
      {[...atoms].sort((a,b)=>a.z-b.z).map(a=><g key={a.i} transform={'translate('+a.x+' '+a.y+') scale('+((a.amber?18:13)+a.z*1.35)/18+')'}>
        <circle r="18" fill={a.amber?'url(#gold-ion)':'url(#brown-ion)'} stroke="currentColor" strokeWidth="1.4"/>
        <path d="M-17 -5Q-4 13 13 -12A17.9 17.9 0 0 1 -17 -5" fill="url(#hatching)"/>
        <path d="M-15 5Q-1 26 16 1M-12 5Q0 20 14 3M-9 -9Q-2 -15 6 -12" fill="none" stroke="currentColor" strokeWidth=".85"/>
      </g>)}
      <g fontFamily="var(--display-face)" fontStyle="italic" fontSize="20" fill="currentColor">
        <text x="9" y="42">Cl⁻</text><text x="392" y="263">Na⁺</text>
        <circle cx="24" cy="65" r="11" fill="url(#gold-ion)" stroke="currentColor"/>
        <circle cx="407" cy="226" r="8" fill="url(#brown-ion)" stroke="currentColor"/>
      </g>
    </svg>
    <p>Fig. 2 &nbsp;·&nbsp; The structure of rock salt</p>
    <label>Rotate<input type="range" min="0" max="180" value={angle} aria-valuetext={angle+' degrees'} onChange={e=>setAngle(e.currentTarget.valueAsNumber)}/><output>{angle}°</output></label>
  </div>;
}

function Question(){
  const [answer,pick]=useState<number|null>(null);
  return <div className="quick-question">
    <h3>{crystal.question}</h3>
    {crystal.options.map((text,i)=><button key={text} aria-pressed={answer===i} onClick={()=>pick(i)}>{'ABC'[i]}. {text}</button>)}
    <p role="status">{answer!==null && (answer===crystal.answer?'Exactly. Salt ions repeat in a lattice.':'Try again. Look for a repeating pattern.')}</p>
  </div>;
}

export function Inside(){
  const [active,select]=useState(0);
  const {value,revise,local}=useLabNote(crystal.slug);
  return <section id="inside" tabIndex={-1} className="inside margin" aria-labelledby="inside-heading">
    <h2 id="inside-heading">Inside the <em>Laboratory</em></h2>
    <div className="sampler">
      <div className="destinations">
        {previews.map(({label,copy,href,link},i)=><div className="destination" key={label}>
          <h3><button aria-expanded={active===i} aria-controls="sample" onClick={()=>select(active===i ? -1 : i)}>
            <span className="numeral" aria-hidden="true">{['I.','II.','III.','IV.'][i]}</span>{label}{active===i?<Minus/>:<Plus/>}
          </button></h3>
          {active===i && <div className="destination-copy">
            <p>{copy}</p><a className="pen-link" href={href}>{link} <ArrowUpRight size={19}/></a>
          </div>}
        </div>)}
      </div>
      <div className="sample-sheet" id="sample" role="region" aria-label={(previews[active]?.label ?? 'Physix')+' preview'}>
        <div className="sample-inner" key={active}>
          {active===-1 && <div className="sample-intro">
            <img src="/plates/telescope.webp" alt="" width="1536" height="1024"/>
            <p>Choose a tool to try it here.</p>
          </div>}
          {active===0 && <Lattice/>}
          {active===1 && <div className="sample-theory"><Plate item={crystal}/><h3>{crystal.concept}</h3><p>{crystal.explanation}</p></div>}
          {active===2 && <Question/>}
          {active===3 && <div className="sample-notes">
            <label htmlFor="quick-note">{crystal.title}</label>
            <textarea id="quick-note" placeholder="I noticed that the ions…" value={value} onChange={e=>revise(e.currentTarget.value)}/>
            <small role="status">{!local?'Storage unavailable. Copy your note before leaving.': value?'Saved in your notebook':'Notes save as you type'}</small>
          </div>}
        </div>
      </div>
    </div>
  </section>;
}

function Tank({fraction,sinks}:{fraction:number;sinks:boolean}){
  // The waterline crosses the near face of a 132-unit block. The ellipse
  // sits behind that face, leaving the submerged height directly measurable.
  const water=235-44*fraction;
  const block=sinks ? 295 : water-132*(1-fraction);
  return <figure className="beaker">
    <svg className="tank" viewBox="0 0 500 500" role="img"
      aria-label={sinks?'The block rests on the bottom':Math.round(fraction*100)+'% of the block is under water'}>
      <defs>
        <linearGradient id="amber-wash" x1="0" x2=".12" y1="0" y2="1">
          <stop stopColor="#FFC15C" stopOpacity=".42"/>
          <stop offset=".62" stopColor="#FFC15C" stopOpacity=".21"/>
          <stop offset="1" stopColor="#EE7022" stopOpacity=".39"/>
        </linearGradient>
        <linearGradient id="wood-wash" x1="0" y1="0" x2=".92" y2=".54">
          <stop stopColor="#FFC15C"/><stop offset=".4" stopColor="#ffad4f"/><stop offset="1" stopColor="#EE7022"/>
        </linearGradient>
        <pattern id="crosscut" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
          <path d="M0 0V5M3 1V4" stroke="currentColor" strokeWidth=".95"/>
        </pattern>
        <clipPath id="glass-wall">
          <path d="M49 72H455V416C455 442 49 442 49 416Z"/>
        </clipPath>
      </defs>
      <image href="/plates/beaker.webp" width="500" height="500"/>
      <g clipPath="url(#glass-wall)">
        <g className="water-level" style={{transform:'translateY('+water+'px)'}}>
          <ellipse cx="252" cy="-15" rx="203" ry="15" fill="#FFC15C" fillOpacity=".35" stroke="currentColor" strokeWidth="1.2"/>
          <ellipse cx="252" cy="-15" rx="198" ry="12" fill="none" stroke="currentColor" opacity=".55"/>
        </g>
        <g className="block" style={{transform:'translateY('+block+'px)'}} stroke="currentColor" strokeLinejoin="round">
          <path d="M166 0L205 -19H337L298 0Z" fill="#FFC15C" strokeWidth="2"/>
          <path d="M298 0L337 -19V113L298 132Z" fill="#EE7022" strokeWidth="2"/>
          <path d="M298 0L337 -19V113L298 132Z" fill="url(#crosscut)"/>
          <path d="M166 0H298V132H166Z" fill="url(#wood-wash)" strokeWidth="2"/>
          <path d="M169 129V3H295M169 1L206 -16H323" fill="none" stroke="#FFF4D2"/>
          <path d="M175 -2L209 -17M198 -2L226 -16M225 -2L256 -16M263 -3L290 -16M271 -2L304 -17M187 -3H298" fill="none"/>
          <g opacity=".77" fill="none" strokeWidth=".92">
            {Array.from({length:17},(_,i)=><path key={i} transform={'translate(0 '+(7+i*7.4)+')'}
              d={i%3===0?'M167 1Q193 -4 221 0T297 -2 M173 3L213 2':'M167 0C209 4 237 -6 260 0T296 -1 M252 3L285 4'}/>)}
            <path d="M184 0Q189 44 185 65M291 131L294 58M177 124L239 128M303 1V112M332 -12V111"/>
          </g>
          <path d="M166 66H298" strokeDasharray="5 4" strokeWidth="2"/>
        </g>
        <g className="water-level" style={{transform:'translateY('+water+'px)'}}>
          <path d="M49 -15C49 5 455 5 455 -15V366H49Z" fill="url(#amber-wash)"/>
          <path d="M49 -15C49 5 455 5 455 -15" fill="none" stroke="currentColor" strokeWidth="1.5"/>
          <path d="M55 -13C85 5 442 4 450 -12M71 -6Q183 8 411 -3" fill="none" stroke="#FFF4D2" strokeWidth="2"/>
          {Array.from({length:18},(_,i)=><path key={i} opacity=".52" stroke="#EE7022" strokeWidth=".8"
            d={'M59 '+(12+i*13)+'q28 3 '+(42+i%6*8)+' 1m'+(265-i%6*8)+' 0q30 2 61 -1'}/>)}
          <path d="M81 5V188M88 9V106M419 40V211" stroke="#FFF4D2" opacity=".6" strokeWidth="4"/>
        </g>
      </g>
    </svg>
    <figcaption>Fig. 3 &nbsp;·&nbsp; The displacement of water</figcaption>
  </figure>;
}

export function FloatChallenge(){
  const [density,setDensity]=useState(800);
  const result=computeArchimedes({objectVolumeLiters:1,fluidDensityKgM3:1000,objectDensityKgM3:density});
  const percent=Math.round(result.submergedFraction*100);
  const solved=percent===50;
  const hint=solved?'Precisely half submerged. The block is half as dense as water.':
    result.state==='sinks'?'It sank. Lower the density.':result.state==='neutral'?'The block and water have equal density.':
    percent+'% submerged. '+(percent>50?'Lower the density.':'Raise the density.');
  return <section className="float-trial" aria-labelledby="trial-heading">
    <div className="margin trial-layout">
      <div className="trial-controls">
        <span className="smalltype"><Spark/> A practical exercise</span>
        <h2 id="trial-heading">A question of <em>buoyancy</em></h2>
        <p>Can you make the block float halfway? Adjust its density until the water meets the dashed line.</p>
        <label htmlFor="density">Block density <output htmlFor="density">{density} kg/m³</output></label>
        <input id="density" type="range" min="200" max="1400" step="50" value={density}
          aria-valuetext={density+' kilograms per cubic meter'} onChange={e=>setDensity(e.currentTarget.valueAsNumber)}/>
        <p className="meter-reading" role="status">{hint}</p>
        <div className="trial-actions">
          <a className="press inked" href={openLab(lessons[3])}>Try the 3D lab <ArrowUpRight size={19}/></a>
          <button className="pen-link" onClick={()=>setDensity(800)}><RotateCcw size={17}/>Reset</button>
        </div>
      </div>
      <Tank fraction={result.submergedFraction} sinks={result.state==='sinks'}/>
    </div>
  </section>;
}
