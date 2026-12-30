import type { ExperimentId } from '../components/ExperimentSwitcher';

// A concept keeps its position across the main test, the retest and saved journals.
export type Question = [concept: string, question: string, options: [string, string, string], correct: number, explanation: string];
export const questions: Record<ExperimentId, Question[]> = {
  solids: [
    ['Crystal structure', 'What makes salt a crystal?', ['It feels hard', 'Its particles repeat in a pattern', 'It is white'], 1, 'Follow a row. The same arrangement repeats across the crystal.'],
    ['Ionic bonding', 'Why do the two kinds of ions in salt stick together?', ['Opposite charges attract', 'They have the same charge', 'They sit still'], 0, 'Sodium is positive and chloride is negative. They pull each other closer.'],
    ['Particle motion', 'Warm salt without melting it. What happens to the ions?', ['They grow bigger', 'They shake more in place', 'They stop moving'], 1, 'Heating gives the ions energy to move more around their usual positions.'],
    ['Melting a crystal', 'The salt melts. What happens to the rows?', ['They get longer', 'They freeze in place', 'The regular rows break up'], 2, 'In liquid salt, ions can pass each other instead of staying in rows.'],
    ['Heating glass', 'How does glass change as you heat it?', ['It forms rows', 'It always melts at 801 °C', 'It softens gradually'], 2, 'Glass softens over a range of temperatures. The glass model has no repeating rows.'],
    ['Glass structure', 'Which pattern fits glass?', ['Small groups with no repeating rows', 'Only straight chains', 'Long straight rows'], 0, 'Nearby particles have connections, but the same layout does not repeat across the sample.'],
    ['Polymer chains', 'What makes a polymer chain?', ['A single large atom', 'Loose grains', 'Many small units joined together'], 2, 'Repeating small units join end to end to form a long molecule.'],
    ['Ordering in polymers', 'Look at the coloured strands. What can happen in one polymer?', ['Every chain must be straight', 'Some sections line up and others bend', 'All the strands must be separate atoms'], 1, 'The straight patches and tangled patches can belong to the same material.'],
  ],
  archimedes: [
    ['Buoyancy', 'Which way does the water push the block overall?', ['Up', 'Down', 'Only sideways'], 0, 'Water pushes harder at the bottom than at the top. The extra push is upward.'],
    ['Zeroing the scale', 'Why zero the scale with the empty cup on it?', ['To raise the water level', 'To make the block lighter', 'To measure only the spilled water'], 2, 'Zeroing removes the weight of the cup from the reading.'],
    ['Floating depth', 'The block is half as dense as water. How much stays underwater?', ['Half', 'One quarter', 'All of it'], 0, 'Half the block pushes aside enough water to balance its whole weight.'],
    ['Displaced volume', 'Half of a 1 litre block is in the water. How much water spills out?', ['1 litre', '0.5 litres', '2 litres'], 1, 'The water pushed out takes up the same space as the part under water.'],
    ['Weight of displaced water', 'The scale reads 500 g. What is the upward force?', ['500 N', '9.8 N', '4.9 N'], 2, '500 grams is 0.5 kg. Multiply by 9.8 to get 4.9 newtons.'],
    ['Neutral buoyancy', 'The block and water have the same density. What can the block do?', ['Shoot up', 'Stay fully underwater without moving', 'Always fall'], 1, 'The upward push equals the weight even with the whole block underwater.'],
    ['Density and sinking', 'Keep the size fixed and make the block denser than water. What happens?', ['It sinks', 'It rises', 'It becomes weightless'], 0, 'Even the whole block cannot push aside enough water to balance its weight.'],
    ['Support from the bottom', 'The block rests on the bottom. What helps the water hold it up?', ['The floor of the tank', 'The cup outside', 'Nothing'], 0, 'The floor pushes up too. Together the floor and water balance the weight.'],
  ],
  bernoulli: [
    ['Pressure forces', 'What helps move water forward in the pipe?', ['Its colour', 'The pipe length alone', 'A push from higher pressure behind it'], 2, 'Pressure is a push on each bit of area. A difference in pressure can speed water up.'],
    ['Flow at equal widths', 'Both ends have the same width. Water enters at 1 m/s. How fast does it leave?', ['2 m/s', '1 m/s', '4 m/s'], 1, 'The same volume passes both ends each second. Equal areas mean equal speeds.'],
    ['Cross-sectional area', 'Halve the diameter of a round opening. How much area remains?', ['Half', 'Twice as much', 'One quarter'], 2, 'Area depends on diameter squared. Half times half is a quarter.'],
    ['Flow speed and area', 'Water enters the 10 cm end at 1 m/s. How fast is it at the 5 cm end?', ['0.5 m/s', '4 m/s', '2 m/s'], 1, 'The smaller opening has one quarter of the area, so water moves four times faster.'],
    ['Pressure and speed', 'In a level pipe the water speeds up. What happens to its pressure?', ['It falls', 'It rises', 'It stays the same'], 0, 'Pressure supplies the energy needed to move faster.'],
    ['Height and flow rate', 'Lift the outlet without changing the flow rate or its width. What stays the same?', ['Outlet pressure', 'Outlet height', 'Outlet speed'], 2, 'The outlet still passes the same volume each second through the same area.'],
    ['Pressure and height', 'Lift the outlet by 1 metre at the same water speed. How much pressure does that cost?', ['9.8 kPa', '98 kPa', '1 kPa'], 0, 'Water density times gravity times height gives 9,800 pascals, or 9.8 kilopascals.'],
    ['Energy conservation', 'What stays constant along the flow in this ideal pipe?', ['Height alone', 'Total energy per unit volume', 'Speed alone'], 1, 'Add the energy from pressure, motion and height. The total stays the same because the model ignores friction.'],
  ],
  venturi: [
    ['Measuring flow', 'What does this meter help us find?', ['The age of the pipe', 'How fast water flows', 'The water temperature'], 1, 'A difference in water levels helps us work out the flow speed.'],
    ['The throat', 'Where is the throat?', ['In the narrow middle', 'At the widest end', 'In the left tube'], 0, 'The throat is the smallest opening along the main pipe.'],
    ['Conservation of flow', 'Every second, how much water passes the throat compared with the wide end?', ['Twice as much', 'Half as much', 'The same amount'], 2, 'Water is not building up or leaking. The same amount must pass each section.'],
    ['Radius and speed', 'The radius drops from 5 cm to 2.5 cm. How does the speed change?', ['It doubles', 'It halves', 'It becomes four times as fast'], 2, 'Halving the radius leaves a quarter of the area. The same water must move four times faster.'],
    ['Reading the tubes', 'Which tube has the higher water level?', ['Both levels match', 'The one at the throat', 'The one at the wide section'], 2, 'The slower water in the wide section has more pressure to push water up its tube.'],
    ['Pressure at the throat', 'Why is the level lower above the throat?', ['Water is missing', 'The water pressure is lower', 'The pipe is higher'], 1, 'Faster water in the narrow section has less pressure to push water up the tube.'],
    ['Speed and level difference', 'Halve both speeds. How much of the gap remains?', ['One quarter', 'Half', 'All of it'], 0, 'The gap depends on the speeds squared. Halving both leaves one quarter of the gap.'],
    ['Comparing flow rates', 'In this same meter, the gap gets bigger. What does that tell you?', ['The tank is empty', 'Flow has stopped', 'Flow is faster'], 2, 'Faster flow makes the pressure difference larger. That moves the two levels farther apart.'],
  ],
  torricelli: [
    ['Water pressure', 'What pushes water out of the hole?', ['Pressure from water above the hole', 'The colour of the tank', 'The air outside alone'], 0, 'Inside the tank the water above the hole adds pressure. Outside there is only air pressure.'],
    ['Depth above the hole', 'The surface is 1.5 m high. The hole is 1 m high. How much water is above it?', ['2.5 m', '1.5 m', '0.5 m'], 2, 'Subtract the height of the hole from the surface height.'],
    ['Exit speed', 'The depth above the hole goes from 0.5 m to 2 m. What happens to exit speed?', ['It halves', 'It doubles', 'It becomes four times as fast'], 1, 'Speed depends on the square root of depth. Four times the depth gives twice the speed.'],
    ['The path of the jet', 'What bends the stream downwards?', ['The hole', 'Gravity', 'The tank wall'], 1, 'Water moves forward while gravity pulls it down. These motions make the curve.'],
    ['Horizontal range', 'Keep the hole in place and add water. Where will the jet land?', ['Farther away', 'Closer', 'In the same spot'], 0, 'The fall takes just as long, but the water travels forward faster.'],
    ['Time in the air', 'Lift the hole without raising the surface. How does the time in the air change?', ['It gets shorter', 'It gets longer', 'It stays the same'], 1, 'The water now has farther to fall.'],
    ['Matching ranges', 'With water at 3 m, compare holes at 1 m and 2 m. Which jet goes farther?', ['The lower one', 'The higher one', 'They reach the same spot'], 2, 'The lower jet is faster, but the higher one falls for longer. Here those effects balance.'],
    ['Maximum range', 'Water reaches 3 m. Where should you put the hole for the longest reach?', ['1.5 m above the floor', 'At the surface', 'At the floor'], 0, 'Halfway up gives the best balance between speed and time in the air.'],
  ],
  searle: [
    ['Wire stiffness', 'What are we trying to find out about this wire?', ['Its colour', 'How hot it gets', 'How hard it is to stretch'], 2, 'We compare the pulling force with the change in length to find how stiff the material is.'],
    ['Reference wire', 'Why leave the weight on the left wire alone?', ['To keep a steady comparison', 'To make it snap', 'To increase friction'], 0, 'The left wire gives a reference. A change in room temperature affects both wires similarly.'],
    ['Wire dimensions', 'What should you measure before adding extra weights?', ['Only the frame width', 'Wire length and diameter', 'Only the height of the table'], 1, 'Length and thickness affect how far a wire stretches under a given pull.'],
    ['Levelling the frame', 'Where should the bubble be when you record a reading?', ['At the far left', 'At either end', 'In the middle'], 2, 'Returning to the middle lets you compare readings with the frame level each time.'],
    ['Weight and force', 'One extra disc has a mass of 0.5 kg. How much pull does it add?', ['4.9 N', '0.5 N', '9.8 N'], 0, 'Multiply 0.5 kg by 9.8 to get 4.9 newtons.'],
    ['Stretch under load', 'Why does the level tilt when you add a disc?', ['The right wire stretches', 'The left wire gets shorter', 'The bubble gets heavier'], 0, 'The extra load pulls the right frame down and moves the bubble.'],
    ['Change in length', 'The reading goes from 0.36 mm to 0.72 mm. How much did the wire stretch?', ['1.08 mm', '0.36 mm', '0.72 mm'], 1, 'Subtract the first reading from the second after centring the bubble both times.'],
    ['Elastic behaviour', 'One disc stretches this wire by 0.36 mm. What do two discs give in the same elastic range?', ['No change', '0.18 mm', 'About 0.72 mm'], 2, 'With the same wire in this range, twice the added pull gives twice the extension.'],
  ],
};

type RecallQuestion = [question: string, options: [string,string,string], correct: number, explanation: string];
const recallQuestions: Record<ExperimentId, RecallQuestion[]> = {
  solids: [
    ['A new sample looks like salt. What would confirm that it is a crystal?', ['A smooth surface', 'A high mass', 'A repeating arrangement in all directions'], 2, 'The same small pattern repeats throughout a crystal, even when the outside looks rough.'],
    ['A negative chloride ion has a positive sodium ion beside it. Which way does it pull the sodium ion?', ['Away from itself', 'Towards itself', 'It exerts no force'], 1, 'The two charges have opposite signs, so the ions attract each other.'],
    ['Cool solid salt from 600 °C to room temperature. What changes?', ['The ions vibrate less', 'The ions disappear', 'The rows melt'], 0, 'Cooling takes energy away. The ions still move, but they shake less.'],
    ['What can an ion do in melted salt that it cannot normally do in the solid?', ['Stop having a charge', 'Move past its neighbours freely', 'Grow into a chain'], 1, 'The fixed pattern breaks down as the salt melts. Ions can then move through the liquid.'],
    ['Why can hot glass be bent before it flows freely?', ['It softens over a range of temperatures', 'It is made of salt', 'It has a single sharp melting point'], 0, 'As the glass gets warmer it becomes easier to reshape, a little at a time.'],
    ['Are the particles in a piece of glass completely disconnected?', ['Yes, they are free gas particles', 'No, they form a perfect repeating grid', 'No, neighbours are linked without a repeating grid'], 2, 'Particles can be linked locally even when distant groups have different arrangements.'],
    ['You trace a single long strand in the model. What holds it together?', ['Links between repeating units', 'Air trapped between atoms', 'Separate unconnected crystals'], 0, 'The units are bonded end to end to form one large molecule.'],
    ['Two short stretches of a chain line up. What can the rest of that chain do?', ['It must vanish', 'It must stay straight', 'It can curve into a tangle'], 2, 'A chain can run through both ordered and tangled regions of a polymer.'],
  ],
  archimedes: [
    ['Which face of a submerged block feels more water pressure?', ['The top', 'The bottom', 'Both feel the same'], 1, 'The bottom is deeper. The extra pressure there gives the block an upward push.'],
    ['You forget to zero the scale with the cup on it. What will the scale include?', ['Only the block', 'The cup and the collected water', 'Only the water'], 1, 'The scale supports both. Zeroing first removes the cup from the measurement.'],
    ['A block has a density of 750 kg/m³ in water of density 1,000 kg/m³. How much is underwater?', ['One quarter', 'One half', 'Three quarters'], 2, 'For a floating block the fraction underwater is 750 divided by 1,000, or three quarters.'],
    ['Half of a 1.4 litre block is underwater. How much water leaves a full tank?', ['0.7 litres', '1.4 litres', '0.35 litres'], 0, 'Only the submerged part displaces water. Half of 1.4 litres is 0.7 litres.'],
    ['The cup catches 1 kg of water. How strong is the upward push?', ['1 N', '9.8 N', '98 N'], 1, 'The upward force equals the weight of that water. One kilogram weighs about 9.8 N.'],
    ['A fully submerged block stays where you release it without touching the tank. How do the forces compare?', ['They balance', 'Weight is larger', 'Water pushes harder'], 0, 'When weight and the upward push balance, the block can stay at rest in the water.'],
    ['A 1,500 kg/m³ block is held just below the surface of water. Why does it drop when released?', ['Water stops pushing', 'It has no volume', 'It weighs more than the water it displaces'], 2, 'The block is denser. Even when fully submerged, it weighs more than the same volume of water.'],
    ['A heavy block rests on the tank floor. What happens to the upward push from the floor if the block gets heavier at the same size?', ['It decreases', 'It increases', 'It stays the same'], 1, 'The displaced volume stays the same. The floor supports the extra weight.'],
  ],
  bernoulli: [
    ['The pressure behind a small slice of water is higher than in front. Which way is the net pressure force in a straight pipe?', ['Forwards', 'Backwards', 'There is no push'], 0, 'The larger push from behind wins over the smaller push from in front.'],
    ['The ends have equal areas. If water enters at 2 m/s, what is the exit speed?', ['1 m/s', '4 m/s', '2 m/s'], 2, 'Equal volumes must pass through the equal openings each second, so the speeds match.'],
    ['A round opening grows from 5 cm to 10 cm across. How does its area change?', ['It becomes four times as large', 'It doubles', 'It stays the same'], 0, 'Doubling the diameter doubles both dimensions of the circle. Its area grows by two times two.'],
    ['Water enters a 10 cm pipe at 2 m/s. It leaves through a 5 cm opening. How fast does it leave?', ['4 m/s', '1 m/s', '8 m/s'], 2, 'The outlet has a quarter of the inlet area. Four times 2 m/s is 8 m/s.'],
    ['A level outlet gets wider, slowing the water. What happens to its pressure in this ideal pipe?', ['It falls', 'It rises', 'It disappears'], 1, 'As motion takes less energy, more energy is available as pressure at the same height.'],
    ['Lower the outlet and keep its area and the flow rate fixed. What happens to the exit speed?', ['It stays the same', 'It doubles', 'It falls'], 0, 'Speed is flow rate divided by area. Neither has changed.'],
    ['Raise the outlet by half a metre at the same water speed. How much pressure is lost?', ['9.8 kPa', '4.9 kPa', '49 kPa'], 1, 'A one metre rise costs about 9.8 kPa in water. Half the rise costs half as much.'],
    ['Water speeds up and climbs. Where does the extra energy for both changes come from?', ['Extra water entering halfway', 'Friction', 'A drop in pressure'], 2, 'The ideal flow keeps the same total energy per volume. The pressure contribution falls as the others rise.'],
  ],
  venturi: [
    ['Which measurement lets this meter estimate flow speed?', ['Water colour', 'The length of the table', 'The difference between the two levels'], 2, 'The levels show the pressure difference between two widths of the pipe. That difference depends on speed.'],
    ['Where would you measure the throat radius?', ['In the vertical tube', 'At the tightest part of the main pipe', 'At the broad entrance'], 1, 'Follow the main flow. The throat is the section where the opening is smallest.'],
    ['About 7.85 litres pass the wide end each second. How much passes the throat in the same time?', ['About 7.85 litres', 'About 4 litres', 'About 16 litres'], 0, 'No water is stored or lost, so the volume per second is the same at both sections.'],
    ['The inlet radius is 5 cm and the throat radius is 2.5 cm. If water enters at 0.5 m/s, how fast is it in the throat?', ['1 m/s', '2 m/s', '0.25 m/s'], 1, 'The throat has a quarter of the area, so multiply 0.5 by four to get 2 m/s.'],
    ['Which section pushes water less far up its upright tube?', ['The throat', 'The wide section', 'They push equally far'], 0, 'The faster flow at the throat has less pressure, so its column is lower.'],
    ['Widen the throat with the inlet speed fixed. Why does the level above the throat rise?', ['The water weighs less', 'Gravity stops', 'Slower water there has higher pressure'], 2, 'A wider throat lets the water slow down. More pressure is then available to push water up its tube.'],
    ['Double the inlet speed without changing the pipe. How much does the gap grow?', ['It doubles', 'It becomes four times as large', 'It stays the same'], 1, 'Both speeds double. The difference of their squares becomes four times as large, and so does the gap.'],
    ['In the same meter, the gap shrinks. What has changed?', ['The flow has slowed', 'The flow is faster', 'Nothing about the flow'], 0, 'A smaller speed gives a smaller pressure difference between the same two openings.'],
  ],
  torricelli: [
    ['The hole stays in place. What increases the pressure inside it?', ['Lowering the surface', 'Adding more water above it', 'Making the tank wider at the same depth'], 1, 'More depth means more water pressing down above the hole.'],
    ['A hole is 1.5 m above the floor. Water reaches 2.5 m. How deep is the hole below the surface?', ['1 m', '1.5 m', '4 m'], 0, 'Take the height of the hole away from the surface height. That leaves one metre of water.'],
    ['Water depth above the hole falls from 2 m to 0.5 m. What happens to exit speed?', ['It doubles', 'It falls to a quarter', 'It falls to half'], 2, 'The depth is now one quarter. The square root of one quarter is one half.'],
    ['After a drop leaves the hole, which part of its speed increases as it falls, ignoring air resistance?', ['Downward speed', 'Forward speed', 'Both equally'], 0, 'Gravity pulls the drop down. There is no horizontal force to speed it up forwards.'],
    ['Drain some water while keeping the hole fixed and covered. Where does the jet land?', ['Farther away', 'Closer to the tank', 'At the same point'], 1, 'The fall time stays the same but the drop leaves more slowly, so it covers less ground.'],
    ['Move the hole closer to the floor. What happens to the time each drop takes to land?', ['It doubles', 'It stays the same', 'It gets shorter'], 2, 'The drop has a shorter distance to fall under gravity.'],
    ['Water reaches 3 m. Which other hole matches the reach of a hole 0.5 m above the floor?', ['2.5 m', '1.5 m', '1 m'], 0, 'At 2.5 m the fall height and water depth have swapped places. Their product and the range are unchanged.'],
    ['Water reaches 2 m. Which hole gives the greatest reach?', ['0.5 m', '1 m', '1.75 m'], 1, 'At 1 m the hole is halfway up. This gives the best combination of exit speed and time to fall.'],
  ],
  searle: [
    ['Two equal-sized wires carry the same load. Which material is stiffer?', ['The one that stretches less', 'The one that stretches more', 'The shinier one'], 0, 'A stiffer material stretches less for the same pull when both wires have the same length and thickness.'],
    ['Both wires warm up by the same amount. Why is it helpful to compare them?', ['It adds weight', 'It prevents heating', 'Much of the change due to warmth cancels out'], 2, 'Both wires get slightly longer together, so the difference mainly shows what the extra load did.'],
    ['Two steel wires have the same length and carry equal loads. Which stretches more?', ['The thinner one', 'The thicker one', 'Both always stretch equally'], 0, 'The thinner wire has less cross-sectional area carrying the pull. It stretches more.'],
    ['After adding a disc the bubble moves off centre. What should you do before reading the scale?', ['Take the reading at once', 'Turn the screw until the bubble is centred', 'Remove the other wire'], 1, 'Each reading needs the same level frame. The screw movement then measures the stretch.'],
    ['You add two 0.5 kg discs. How much extra force pulls down?', ['1 N', '4.9 N', '9.8 N'], 2, 'The discs add up to 1 kg. Its weight is about 9.8 N.'],
    ['Remove the added disc without turning the screw. What does the stretched wire do in its elastic range?', ['It stretches farther', 'It shortens again', 'It breaks'], 1, 'Taking the extra pull away lets the elastic wire return towards its original length.'],
    ['The centred reading was 0.00 mm and is now 0.72 mm. How much length was added?', ['0.72 mm', '1.44 mm', '0.36 mm'], 0, 'Subtract the original reading from the new one. The difference is 0.72 mm.'],
    ['Two discs stretch this wire by 0.72 mm. Remove one. What stretch remains in the elastic range?', ['0.72 mm', '0.36 mm', '1.44 mm'], 1, 'Halving the added load halves the extension as long as the wire stays in its elastic range.'],
  ],
};

export function questionFor(topic: ExperimentId, item: { index: number; recall: boolean }): Question {
  const base = questions[topic][item.index];
  return item.recall ? [base[0], ...recallQuestions[topic][item.index]] : base;
}
