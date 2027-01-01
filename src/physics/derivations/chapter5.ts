import { term, type DerivationStep } from './types';

type TeachingLine = Omit<DerivationStep, 'latex' | 'narration'>;

function line(termId: string, termLabel: string, sceneTargetId: string, simpleExplanation: string, why: string): TeachingLine {
  return {
    termId,
    termLabel,
    sceneTargetId,
    simpleExplanation,
    why,
    value: 0,
    unit: '',
  };
}

function finish(lines: TeachingLine[], equation: string): DerivationStep[] {
  return lines.map(item => ({
    ...item,
    latex: equation,
    narration: item.simpleExplanation ?? item.termLabel ?? item.termId,
  }));
}

const classificationEquation = '\\text{solid structure} \\rightarrow \\{\\text{crystalline},\\;\\text{amorphous},\\;\\text{polymer}\\}';

export function buildClassificationSteps(): DerivationStep[] {
  return finish([
    line('particles', 'particles — the building blocks', 'lattice', 'Every solid is made from particles. The important difference is how those particles are arranged.', 'The chapter classifies solids by structure, not by colour or size.'),
    line('order', 'crystalline — long-range order', 'lattice', 'In a crystal, the same pattern repeats over long distances.', 'Repeating rows explain a sharp shape and a definite melting point.'),
    line('amorphous', 'amorphous — short-range order', 'amorphous', 'In glass and similar solids, particles have nearby neighbours but no repeating pattern far away.', 'Without long-range order, these materials soften over a range of temperatures.'),
    line('polymer', 'polymer — long chains', 'polymer', 'A polymer is made from long molecular chains that can line up, bend or tangle.', 'The chain structure explains why polymers can be strong, flexible or elastic.'),
    line('compare', 'compare the arrangements', 'lattice', 'The classification comes from the pattern we can see: repeated rows, local groups, or linked chains.', 'The microscopic arrangement helps predict macroscopic behaviour.'),
    line('classification', 'Chapter 5 classification', 'lattice', 'Solids are grouped as crystalline, amorphous or polymeric according to their internal arrangement.', 'This is the complete classification introduced at the start of the chapter.'),
  ], classificationEquation);
}

const elasticEquation = [
  term('stress', '\\sigma'), '=', term('force', 'F'), '/', term('area', 'A'),
  ';\\quad', term('strain', '\\epsilon'), '=', term('extension', '\\Delta L'), '/', term('length', 'L'),
].join(' ');

export function buildElasticConstantsSteps(): DerivationStep[] {
  return finish([
    line('force', 'F — applied force', 'force', 'A force is simply a push or pull on the material.', 'We begin with the thing we can apply and measure: a force.'),
    line('area', 'A — area being pushed', 'area', 'The same force feels stronger when it is spread over a smaller area.', 'Stress means force shared by each square metre.'),
    line('stress', 'σ = F/A — stress', 'force', 'Stress tells us how much force acts on each square metre.', 'Dividing force by area changes a total push into a fair comparison between samples.'),
    line('extension', 'ΔL — change in length', 'extension', 'This is how much longer or shorter the sample becomes.', 'A deformation must be compared with the original size.'),
    line('strain', 'ε = ΔL/L — tensile strain', 'extension', 'Strain is the change in length divided by the original length.', 'A ratio lets us compare a short wire and a long wire fairly.'),
    line('volume', 'ΔV/V — volumetric strain', 'volume', 'If pressure changes the volume, we compare the volume change with the starting volume.', 'The same idea works in three dimensions, not only along one line.'),
    line('shear', 'γ = Δx/y — shear strain', 'shear', 'A sideways push shifts the top by Δx while the height is y.', 'Shear strain measures shape change without needing a length increase.'),
    line('modulus', 'Y, K and G — elastic constants', 'wire', 'A modulus is stress divided by the matching strain: it tells how strongly a material resists change.', 'The book uses the same stress/strain idea for stretching, compression and shearing.'),
  ], elasticEquation);
}

const energyEquation = 'U = \\frac{1}{2}F x = \\frac{1}{2}kx^2';

export function buildStrainEnergySteps(): DerivationStep[] {
  return finish([
    line('force', 'F — stretching force', 'force', 'The force starts at zero and grows as the material is stretched.', 'The graph is a straight line only while the material obeys Hooke’s law.'),
    line('average', 'F/2 — average force', 'force', 'Because the force grows from 0 to F, its average value is F/2.', 'Work uses the average force over the whole stretch, not the final force for every millimetre.'),
    line('extension', 'x — extension', 'extension', 'x is the distance through which the end of the material moves.', 'A force does work only when its point of application moves.'),
    line('work', 'W = average force × distance', 'extension', 'Work done is the average pull multiplied by the extension.', 'The shaded triangle under a force–extension graph represents this work.'),
    line('spring', 'F = kx — Hooke’s law', 'wire', 'For an elastic material, doubling the extension doubles the force.', 'This proportional rule lets us replace F with kx.'),
    line('energy', 'U = ½kx² — strain energy', 'wire', 'The work is stored inside the stretched material as elastic potential energy.', 'The final expression is the area of the triangle and the energy held by the material.'),
  ], energyEquation);
}

const floatationEquation = 'F_b = \\rho_l g V_d = W = \\rho_o g V_o';

export function buildFloatationSteps(): DerivationStep[] {
  return finish([
    line('depth', 'pressure difference', 'liquid', 'The lower face is deeper, so the liquid pushes it harder than the upper face.', 'Unequal pressure on opposite faces creates a net upward force.'),
    line('upthrust', 'F_b = ρ_l g V_d', 'buoyancy', 'The upward force equals the weight of liquid pushed aside.', 'This is Archimedes’ principle.'),
    line('weight', 'W = ρ_o g V_o', 'weight', 'The object’s weight pulls it downward.', 'A floating object settles when the upward and downward forces balance.'),
    line('balance', 'F_b = W — floating balance', 'buoyancy', 'When the object floats at rest, upthrust equals weight.', 'There is no acceleration, so the net force must be zero.'),
    line('fraction', 'V_d/V_o = ρ_o/ρ_l', 'object', 'The fraction under water equals object density divided by liquid density.', 'This tells us immediately how much of a floating object is submerged.'),
  ], floatationEquation);
}

const flowRateEquation = 'Q = \\frac{V}{t} = Av';

export function buildFlowRateSteps(): DerivationStep[] {
  return finish([
    line('area', 'A — cross-sectional area', 'pipe', 'Area is the size of the opening the fluid passes through.', 'A wider opening can carry more fluid in the same time.'),
    line('distance', 'Δx = vt — distance travelled', 'flow', 'In time t, fluid moving at speed v travels distance vt.', 'Speed is distance divided by time, so distance is speed multiplied by time.'),
    line('volume', 'V = AΔx — volume passed', 'flow', 'The volume is the opening area multiplied by the distance travelled.', 'A moving slice of fluid has the shape of a short cylinder or prism.'),
    line('rate', 'Q = V/t — volume per second', 'flow', 'Flow rate tells us how much volume crosses a section every second.', 'Dividing by time turns one measured volume into a rate.'),
    line('result', 'Q = Av — rate of flow', 'flow', 'Substituting Δx = vt gives the textbook result Q = Av.', 'This is the starting point for the continuity equation.'),
  ], flowRateEquation);
}

const continuityEquation = 'A_1v_1 = A_2v_2';

export function buildContinuitySteps(): DerivationStep[] {
  return finish([
    line('packet', 'same fluid packet', 'flow', 'We follow the same small packet as it moves from section 1 to section 2.', 'A steady flow does not create or destroy fluid between the two sections.'),
    line('volume1', 'V₁ = A₁Δx₁', 'inlet', 'The volume entering through section 1 is area A₁ times distance Δx₁.', 'Volume is always area multiplied by length.'),
    line('volume2', 'V₂ = A₂Δx₂', 'throat', 'The volume leaving through section 2 is area A₂ times distance Δx₂.', 'The same packet must leave, so the two volumes are equal.'),
    line('distance', 'Δx = vΔt', 'flow', 'In the same time interval, distance equals speed multiplied by time.', 'Replacing distance with speed lets us connect geometry to motion.'),
    line('result', 'A₁v₁ = A₂v₂', 'throat', 'After the equal time cancels, area times speed is the same at both sections.', 'A narrow section must have a larger speed to carry the same flow.'),
  ], continuityEquation);
}

const viscosityEquation = 'F_d = 6\\pi\\eta r v';

export function buildViscositySteps(): DerivationStep[] {
  return finish([
    line('motion', 'moving sphere', 'sphere', 'A small sphere moving through a real liquid drags some liquid with it.', 'Real fluids resist motion because neighbouring layers rub against each other.'),
    line('viscosity', 'η — viscosity', 'liquid', 'Viscosity measures how strongly a fluid resists sliding.', 'Honey has a larger η than water, so it offers more drag at the same speed.'),
    line('radius', 'r — sphere radius', 'sphere', 'A larger sphere touches more liquid.', 'Stokes’ result says drag grows directly with radius.'),
    line('speed', 'v — sphere speed', 'sphere', 'Faster motion produces a larger opposing drag force.', 'At low speed the drag is proportional to v.'),
    line('drag', 'F_d = 6πηrv', 'drag', 'Stokes’ law combines viscosity, size and speed into one drag force.', 'This law is valid for a small smooth sphere moving slowly in a laminar fluid.'),
  ], viscosityEquation);
}

const terminalEquation = 'v_t = \\frac{2r^2g(\\rho_s-\\rho_l)}{9\\eta}';

export function buildTerminalVelocitySteps(): DerivationStep[] {
  return finish([
    line('weight', 'W = 4/3 πr³ρₛg', 'weight', 'The sphere’s weight pulls it downward.', 'Weight is mass multiplied by gravity, and a sphere’s mass is density times its volume.'),
    line('upthrust', 'U = 4/3 πr³ρₗg', 'buoyancy', 'The liquid pushes upward with the weight of liquid displaced.', 'This is the same buoyancy idea used in Archimedes’ principle.'),
    line('drag', 'F_d = 6πηrv', 'drag', 'Viscous drag points upward while the sphere is falling.', 'The drag grows as the sphere moves faster.'),
    line('balance', 'W = U + F_d', 'sphere', 'At terminal speed, the downward weight equals the two upward forces.', 'The forces balance, so acceleration becomes zero.'),
    line('solve', '6πηrv_t = W − U', 'drag', 'We isolate the drag term and replace the speed with terminal speed v_t.', 'Solving one small algebra step at a time keeps the physical meaning visible.'),
    line('result', 'v_t = 2r²g(ρₛ−ρₗ)/(9η)', 'sphere', 'The final speed rises with radius and density difference, but falls when viscosity is larger.', 'This is the textbook terminal-velocity result for a small sphere.'),
  ], terminalEquation);
}
