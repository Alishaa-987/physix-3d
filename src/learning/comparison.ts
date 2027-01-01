import type { ExperimentId } from '../components/ExperimentSwitcher';

type Config = Record<string, string | number>;
type Pair = [what: string, first: Config, second: Config];
const block = (objectDensityKgM3: number, objectVolumeLiters = 1) =>
  ({objectDensityKgM3, objectVolumeLiters, fluidDensityKgM3: 1000});
const salt = (temperatureC: number) => ({solidClass:'crystalline', temperatureC});
const glass = (temperatureC: number) => ({solidClass:'amorphous', temperatureC});
const chain = (temperatureC: number) => ({solidClass:'polymeric', temperatureC});
const pipe = (d2Cm: number, h2M = 1, v1Ms = 1) =>
  ({d1Cm:10, d2Cm, h1M:1, h2M, v1Ms, p1KPa:120, fluidId:'water', dtSec:0.4});
const meter = (r2Cm: number, v1Ms = 1) => ({fluidId:'water', r1Cm:5, r2Cm, v1Ms, p1KPa:110});
const tank = (h1M: number, h2M: number) => ({h1M, h2M, fluidDensityKgM3:1000});
const wire = (slottedCount: number, micrometerMm = 0, wireDiameterMm = 0.36, materialId = 'steel') =>
  ({materialId, wireLengthM:1.5, wireDiameterMm, slottedCount, micrometerMm});

// Both presets drive the same scene as the sliders. Neither depends on which answer is picked.
const pairs: Record<ExperimentId, Pair[]> = {
  solids: [
    ['Compare two solids', glass(25), salt(25)],
    ['Salt temperature', salt(25), salt(350)],
    ['Salt temperature', salt(25), salt(600)],
    ['Salt temperature', salt(600), salt(850)],
    ['Glass temperature', glass(25), glass(700)],
    ['Compare two solids', salt(25), glass(25)],
    ['Compare two solids', glass(25), chain(25)],
    ['Polymer temperature', chain(25), chain(90)],
    ['Salt temperature', salt(600), salt(850)],
    ['Compare two solids', salt(25), glass(25)],
  ],
  archimedes: [
    ['Block density', block(500), block(1000)],
    ['Block volume', block(400,0.5), block(400)],
    ['Block density', block(250), block(500)],
    ['Block volume', block(500,0.5), block(500)],
    ['Block density', block(750), block(500)],
    ['Block density', block(500), block(1000)],
    ['Block density', block(500), block(1500)],
    ['Block density', block(1500), block(2000)],
    ['Block density', block(1000), block(1500)],
    ['Block volume', block(500,0.5), block(500,1)],
  ],
  bernoulli: [
    ['Outlet diameter', pipe(10), pipe(7)],
    ['Inlet speed', pipe(10,1,0.5), pipe(10)],
    ['Outlet diameter', pipe(10), pipe(5)],
    ['Outlet diameter', pipe(10), pipe(5)],
    ['Outlet diameter', pipe(8), pipe(5)],
    ['Outlet height', pipe(5), pipe(5,2)],
    ['Outlet height', pipe(10), pipe(10,2)],
    ['Outlet height', pipe(5), pipe(5,2)],
    ['Outlet diameter', pipe(10), pipe(5)],
    ['Outlet height', pipe(5), pipe(5,2)],
  ],
  venturi: [
    ['Inlet speed', meter(4,0.5), meter(4)],
    ['Throat radius', meter(4), meter(3)],
    ['Throat radius', meter(4), meter(2.5)],
    ['Throat radius', meter(4), meter(2.5)],
    ['Inlet speed', meter(2.5,0.5), meter(2.5)],
    ['Throat radius', meter(3.5), meter(2.5)],
    ['Inlet speed', meter(2.5), meter(2.5,0.5)],
    ['Inlet speed', meter(2.5,0.5), meter(2.5)],
    ['Throat radius', meter(4), meter(2.5)],
    ['Inlet speed', meter(2.5,0.5), meter(2.5)],
  ],
  torricelli: [
    ['Water level', tank(1.5,1), tank(2,1)],
    ['Water level', tank(2,1), tank(1.5,1)],
    ['Water level', tank(1.5,1), tank(3,1)],
    ['Opening height', tank(3,1), tank(3,1.5)],
    ['Water level', tank(1.5,1), tank(3,1)],
    ['Opening height', tank(3,1), tank(3,2)],
    ['Opening height', tank(3,1), tank(3,2)],
    ['Opening height', tank(3,2), tank(3,1.5)],
    ['Water level', tank(1.5,1), tank(3,1)],
    ['Opening height', tank(3,1.5), tank(3,0.5)],
  ],
  searle: [
    ['Added discs', wire(0), wire(1)],
    ['Added discs', wire(1), wire(2)],
    ['Wire diameter', wire(0), wire(0,0,0.48)],
    ['Micrometer', wire(1), wire(1,0.36)],
    ['Added discs', wire(0), wire(1)],
    ['Added discs', wire(1,0.36), wire(2,0.36)],
    ['Levelled readings', wire(1,0.36), wire(2,0.72)],
    ['Levelled readings', wire(1,0.36), wire(2,0.72)],
    ['Added discs', wire(0), wire(1)],
    ['Wire diameter', wire(1), wire(1,0,0.48)],
  ],
};

// Retests change quantities or reverse the comparison to match their wording.
const retests: Partial<Record<ExperimentId, Record<number, Pair>>> = {
  solids: { 2:['Salt temperature',salt(600),salt(25)] },
  archimedes: {
    2:['Block density',block(500),block(750)],
    3:['Block volume',block(500),block(500,1.4)],
    4:['Block density',block(500),block(1000)],
  },
  bernoulli: {
    1:['Inlet speed',pipe(10),pipe(10,1,2)],
    2:['Outlet diameter',pipe(5),pipe(10)],
    3:['Outlet diameter',pipe(10,1,2),pipe(5,1,2)],
    4:['Outlet diameter',pipe(5),pipe(8)],
    5:['Outlet height',pipe(5,2),pipe(5)],
    6:['Outlet height',pipe(10),pipe(10,1.5)],
  },
  venturi: {
    3:['Throat radius',meter(4,0.5),meter(2.5,0.5)],
    5:['Throat radius',meter(2.5),meter(3.5)],
    6:['Inlet speed',meter(2.5,0.5),meter(2.5)],
    7:['Inlet speed',meter(2.5),meter(2.5,0.5)],
  },
  torricelli: {
    1:['Water level',tank(2,1.5),tank(2.5,1.5)],
    2:['Water level',tank(3,1),tank(1.5,1)],
    4:['Water level',tank(3,1),tank(1.5,1)],
    5:['Opening height',tank(3,2),tank(3,1)],
    6:['Opening height',tank(3,0.5),tank(3,2.5)],
    7:['Opening height',tank(2,0.5),tank(2,1)],
  },
  searle: {
    0:['Wire material',wire(1),wire(1,0,0.36,'brass')],
    2:['Wire diameter',wire(1),wire(1,0,0.48)],
    4:['Added discs',wire(0),wire(2)],
    5:['Added discs',wire(1,0.36),wire(0,0.36)],
    6:['Levelled readings',wire(0),wire(2,0.72)],
    7:['Levelled readings',wire(2,0.72),wire(1,0.36)],
  },
};

const units: Record<string,string> = {
  objectDensityKgM3:' kg/m³', objectVolumeLiters:' L', temperatureC:' °C',
  d2Cm:' cm', h2M:' m', h1M:' m', v1Ms:' m/s', r2Cm:' cm',
  wireDiameterMm:' mm', micrometerMm:' mm',
};

export function comparison(id: ExperimentId, item: {index:number; recall:boolean}) {
  const candidate = (item.recall && retests[id]?.[item.index]) || pairs[id]?.[item.index] || pairs[id]?.[0];
  // Journals can outlive a question-set update. Never let an old malformed
  // preset crash the whole 3D lab; fall back to the first valid comparison.
  const pair = Array.isArray(candidate) && candidate.length === 3
    ? candidate
    : pairs[id]?.find(value => Array.isArray(value) && value.length === 3);
  if (!pair) return null;
  const [title, first, second] = pair;
  const fields = Object.keys(first).filter(key => first[key] !== second[key]);
  const presets = [first, second].map(values => ({
    values,
    label: fields.map(key => {
      if (key === 'solidClass') return ({crystalline:'Salt', amorphous:'Glass', polymeric:'Polymer'})[values[key] as string];
      if (key === 'slottedCount') return values[key] + (values[key] === 1 ? ' disc' : ' discs');
      return String(values[key]) + (units[key] ?? '');
    }).join(' · '),
  }));
  return {title,presets};
}
