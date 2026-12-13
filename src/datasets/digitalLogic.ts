import { datasetSchema, type Question } from '../models/schemas'

type Item = [prompt: string, correct: string, incorrect: string]
type Entry = [
  id: string, title: string, explanation: string, prerequisites: string[],
  minutes: number, importance: number, competency: string, misconception: string,
  example: string, practice: string, diagnostic: Item, reassessment: Item,
]

// Manually curated demonstration content.
const entries: Entry[] = [
  ['number', 'Number systems', 'In positional notation each digit is weighted by a power of the base.',
    [], 6, 3, 'Calculate positional weights.', 'Digit weights are identical in every base.',
    'In base eight, 17 is 1 × 8 + 7 = 15 in decimal.', 'Convert octal 24 to decimal (20).',
    ['Why is octal 12 equal to decimal 10?', 'The 1 has weight eight.', 'The 1 has weight ten.'],
    ['What is hexadecimal 20 in decimal?', '32, because the 2 has weight sixteen.', '20, because the 2 has weight ten.']],
  ['binary', 'Binary representation', 'Unsigned binary uses positional weights 1, 2, 4, 8 and so on, from right to left.',
    ['number'], 6, 4, 'Decode unsigned bit patterns.', 'Each bit contributes the same amount.',
    'Binary 101 is 4 + 1 = 5.', 'Encode decimal 6 as three bits (110).',
    ['Why does 110 represent six?', 'The two set bits have weights four and two.', 'The two set bits both have weight three.'],
    ['What does unsigned 1001 represent?', 'Nine, from eight plus one.', 'Five, from four plus one.']],
  ['boolean', 'Boolean algebra', 'Boolean algebra simplifies expressions over values zero and one.',
    [], 8, 5, 'Simplify Boolean expressions.', 'A variable and its complement can both be true.',
    'A AND NOT A is always zero.', 'Simplify A OR (A AND B) (A).',
    ['Why is A OR NOT A always one?', 'Exactly one of A and NOT A is true.', 'A and NOT A are both always true.'],
    ['What is (A AND B) OR (A AND NOT B)?', 'A, by factoring A and applying complementation.', 'B, because the two A terms cancel.']],
  ['gates', 'Logic gates', 'Logic gates implement Boolean operations. XOR is high when two inputs differ.',
    ['boolean'], 7, 5, 'Evaluate basic gate outputs.', 'XOR and OR give identical results for every input.',
    'For inputs 1 and 1, OR gives 1 and XOR gives 0.', 'Evaluate NAND for inputs 1 and 0 (1).',
    ['Why is XOR(1,1) zero?', 'Both inputs are equal.', 'Every gate with two high inputs outputs zero.'],
    ['Which gate detects inequality between two bits?', 'XOR, which is high for 01 and 10.', 'AND, which is high for 11.']],
  ['comb', 'Combinational circuits', 'The outputs of a combinational circuit depend on current inputs.',
    ['gates'], 9, 4, 'Relate combinational outputs to input combinations.', 'Combinational logic needs previous inputs.',
    'A half-adder uses XOR for sum and AND for carry.', 'Compute half-adder outputs with inputs 1 and 1 (sum 0, carry 1).',
    ['Can two equal input vectors yield different settled outputs?', 'No, the output function is determined by the current vector.', 'Yes, because the previous input is stored.'],
    ['How does a 2:1 multiplexer determine its output?', 'The current select bit chooses the current value of one input.', 'The previous output determines which input is stored.']],
  ['clock', 'Clock signals', 'A clock edge marks a sampling event for edge-triggered storage.',
    [], 6, 4, 'Identify a clock sampling event.', 'A rising edge lasts throughout the high portion of a clock.',
    'A rising edge is the transition from zero to one.', 'Identify the falling edge in 0 → 1 → 0 (the second transition).',
    ['When is a rising clock edge?', 'At the low-to-high transition.', 'Throughout the high interval.'],
    ['Which transition triggers a falling-edge device?', 'High to low.', 'Low to high.']],
  ['seq', 'Sequential circuits', 'A sequential circuit can use stored state along with current inputs.',
    ['comb'], 8, 4, 'Distinguish stored state from input.', 'Outputs depend exclusively on current inputs.',
    'A traffic-light controller can give different outputs for identical inputs because its stored phase differs.', 'Name the state in a two-phase controller (the current phase).',
    ['Why can a controller respond differently to identical input?', 'Its stored state may differ.', 'Identical inputs always imply identical state.'],
    ['Why can an incrementer attached to a register form a counter?', 'The register retains the previous count.', 'The incrementer alone remembers its preceding result.']],
  ['ff', 'Flip-flops', 'An edge-triggered flip-flop stores one bit and updates at its active clock edge.',
    ['seq', 'clock'], 8, 5, 'Describe edge-triggered storage.', 'A flip-flop tracks its input continuously.',
    'Between rising edges the output of a positive-edge-triggered flip-flop holds.', 'Predict whether an input change between edges immediately updates Q (no).',
    ['What happens to Q between active edges in normal operation?', 'It holds the stored bit.', 'It changes with every input transition.'],
    ['How many state bits does one flip-flop store?', 'One.', 'One per clock edge.']],
  ['dff', 'D flip-flops', 'At the active edge, a D flip-flop stores the sampled D value as Q.',
    ['ff'], 8, 5, 'Apply Q next = D at the active edge.', 'D must equal the old Q.',
    'If Q is 1 and D is 0 before the edge, Q becomes 0 after it.', 'Determine D to change Q from 0 to 1 (D = 1).',
    ['If Q = 0 and D = 1 at the active edge, what follows?', 'Q becomes 1 because it samples D.', 'Q stays 0 because it samples old Q.'],
    ['What feedback causes a D flip-flop to toggle every edge?', 'D = NOT Q.', 'D = Q.']],
  ['jkff', 'JK flip-flops', 'A JK flip-flop holds for 00, resets for 01, sets for 10 and toggles for 11 at its active edge.',
    ['ff'], 8, 3, 'Apply the JK truth table.', 'J = K = 1 is forbidden on a JK flip-flop.',
    'With J = K = 1 and Q = 0, Q becomes 1 at the active edge.', 'Find J and K that force Q to zero (J = 0, K = 1).',
    ['What does J = K = 1 do at an active edge?', 'Toggles the stored bit.', 'Produces a forbidden state.'],
    ['What does J = 1, K = 0 do at the active edge?', 'Sets Q to 1.', 'Resets Q to 0.']],
  ['state', 'State tables', 'A state table maps each current state and input combination to its next state.',
    ['seq', 'binary'], 8, 4, 'Read a current-state to next-state mapping.', 'A state-table row displays the same state on both sides.',
    'A mod-4 up count includes the transition 11 → 00.', 'Find the state after 10 in a mod-4 up count (11).',
    ['Which mod-4 up-count row shows wraparound?', 'Current 11, next 00.', 'Current 00, next 11.'],
    ['Which column drives the desired register value?', 'The next-state column for the current row.', 'The current-state column alone.']],
  ['next', 'Next-state logic', 'Use current state and inputs to compute the desired next state. Each D input equals its corresponding next Q bit.',
    ['dff', 'state', 'comb'], 10, 5, 'Derive D inputs from a desired transition.', 'Copy the current Q bits directly into D for every transition.',
    'For a desired transition 011 → 100, drive D2D1D0 = 100 before the edge.', 'Find D2D1D0 for 101 → 110 (110).',
    ['For a desired transition 010 → 011, what drives the D inputs?', '011, because D encodes the desired next state.', '010, because D must copy current Q.'],
    ['If the current state is 111 and the next state is 000, what must D2D1D0 be?', '000, so the edge loads the desired next state.', '111, so D matches current Q.']],
  ['sync', 'Synchronous counters', 'All flip-flops share one clock. For a three-bit mod-8 binary up counter, each bit toggles when every lower bit is one.',
    ['next', 'clock'], 12, 5, 'Derive synchronous mod-8 D input equations.', 'Every D input toggles at every edge or copies its current Q.',
    'D0 = NOT Q0, D1 = Q1 XOR Q0, D2 = Q2 XOR (Q1 AND Q0). For 011 these evaluate to 100.', 'Evaluate the three equations at 101 (result 110).',
    ['Which equations implement a synchronous mod-8 up counter using D flip-flops?', 'D0 = NOT Q0, D1 = Q1 XOR Q0, D2 = Q2 XOR (Q1 AND Q0).', 'D0 = Q0, D1 = Q1, D2 = Q2.'],
    ['Why does D2 use Q2 XOR (Q1 AND Q0) in the original mod-8 up counter?', 'The upper bit flips exactly when both lower bits are one.', 'The upper bit flips whenever either lower bit is one.']],
  ['async', 'Asynchronous counters', 'In a ripple counter, a stage output clocks the next stage. Updates propagate through successive stages.',
    ['ff', 'binary'], 9, 3, 'Explain ripple propagation.', 'All ripple-counter stages receive the same clock.',
    'With falling-edge-triggered toggle stages, a falling Q0 clocks the next stage.', 'Explain why decoded ripple outputs can glitch (unequal transition times).',
    ['Why may a ripple counter briefly show an intermediate count?', 'The stages update after successive propagation delays.', 'All bits update simultaneously.'],
    ['Which stage receives the external clock in a typical ripple chain?', 'The least-significant stage.', 'Every stage directly.']],
  ['updown', 'Up/down counters', 'A direction input selects increment or decrement. For a binary down count, an upper bit toggles when all lower bits are zero.',
    ['sync'], 10, 3, 'Explain the borrow condition for a binary down counter.', 'The carry and borrow toggle conditions are identical.',
    'In a three-bit down count, 100 → 011 because both lower bits are zero.', 'Give the next state after 000 in mod-8 down mode (111).',
    ['When does bit 2 toggle in a three-bit down counter?', 'When Q1 and Q0 are both zero.', 'When Q1 and Q0 are both one.'],
    ['What is the next state from 011 with down selected?', '010, because the count decreases by one.', '100, because the count increases by one.']],
]

const followups: Record<string, Item> = {
  number: ['What is the weight of the left digit in a two-digit base-5 number?', 'Five, because it is at position one.', 'Ten, because it is the second digit.'],
  binary: ['Which three-bit pattern represents decimal four?', '100, because the high bit has weight four.', '011, because there are two set bits.'],
  boolean: ['What is A AND (A OR B)?', 'A, by absorption.', 'B, because A appears on both sides of AND.'],
  gates: ['Why does NAND(1,1) produce zero?', 'It inverts the high output of AND.', 'It is identical to AND.'],
  comb: ['What outputs does a half-adder produce for inputs 1 and 0?', 'Sum 1 and carry 0.', 'Sum 1 and carry 1.'],
  clock: ['How many rising edges are in 0 → 1 → 0 → 1?', 'Two, one for each low-to-high transition.', 'Three, one for every transition.'],
  seq: ['What distinguishes a register from a combinational decoder?', 'A register can retain a previous value.', 'A decoder retains its output as internal state.'],
  ff: ['How many flip-flops store a three-bit state?', 'Three, because each stores one bit.', 'One, because all bits share an edge.'],
  dff: ['For Q = 1 and D = 0, what follows the active edge?', 'Q becomes 0.', 'Q stays 1.'],
  jkff: ['What happens at the active edge when J and K both equal zero?', 'Q holds its previous value.', 'Q resets to zero.'],
  state: ['Which row describes the transition after binary 01 in a mod-4 up count?', 'Current 01, next 10.', 'Current 01, next 01.'],
  next: ['Which D vector implements the transition 110 → 111?', '111, the required next-state vector.', '110, the current state vector.'],
  sync: ['What D vector and clock arrangement produce the mod-8 transition 101 → 110?', 'D2D1D0 = 110 with one shared clock.', 'D2D1D0 = 101 with one shared clock.'],
  async: ['What drives a later stage clock in a ripple counter?', 'An output from a preceding stage.', 'The same external clock as every other stage.'],
  updown: ['What is the next three-bit state after 100 in down mode?', '011, because the count decreases to three.', '101, because the count increases to five.'],
}

function question(entry: Entry, kind: 'diagnostic' | 'followup' | 'reassessment'): Question {
  const [conceptId, , explanation, , , , competency, misconception, , , diagnostic, reassessment] = entry
  const [prompt, correct, incorrect] = kind === 'diagnostic' ? diagnostic :
    kind === 'followup' ? followups[conceptId] : reassessment
  const right = { id: 'correct', text: correct, score: 1, feedback: explanation, misconceptions: [], missingIdeas: [] }
  const wrong = { id: 'incorrect', text: incorrect, score: 0, feedback: explanation,
    misconceptions: [misconception], missingIdeas: [competency] }
  const alternate = { ...wrong, id: 'clock-error', text: 'Each higher flip-flop should be clocked by the preceding bit.',
    misconceptions: ['Synchronous counter stages use separate ripple clocks.'] }
  return {
    id: `${conceptId}-${kind}`, conceptId, prompt, competencies: [competency],
    choices: conceptId === 'sync' && kind === 'diagnostic' ? [wrong, right, alternate] :
      kind === 'diagnostic' ? [right, wrong] : [wrong, right],
    prerequisiteFocus: conceptId === 'sync' && kind === 'diagnostic' ?
      [{ choiceId: wrong.id, conceptIds: ['next'] }, { choiceId: alternate.id, conceptIds: ['clock'] }] : [],
  }
}

const concepts = entries.map(([id, title, description, prerequisiteIds, estimatedLearningMinutes, importance, competency, misconception]) =>
  ({ id, title, description, prerequisiteIds, estimatedLearningMinutes, importance,
    competencies: [competency], misconceptions: [misconception] }))

export const digitalLogic = datasetSchema.parse({
  graph: { concepts, edges: concepts.flatMap(concept => concept.prerequisiteIds.map(prerequisite =>
    ({ prerequisite, dependent: concept.id }))) },
  lessons: Object.fromEntries(entries.map(entry => [entry[0], {
    diagnostic: [question(entry, 'diagnostic'), question(entry, 'followup')], reassessment: [question(entry, 'reassessment')],
    gift: { conceptId: entry[0], explanation: entry[2], workedExample: entry[8], practiceExercise: entry[9] },
  }])),
})
