// The words. Pure functions of R, the end of a run (see docs/SNATCH.md): the same run always reads the same.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const money = n => '£' + Math.round(+n || 0).toLocaleString('en-GB');
export const clock = s => { s = Math.max(0, Math.ceil(+s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const count = (n, one, many = one + 's') => `${(+n || 0).toLocaleString('en-GB')} ${+n === 1 ? one : many}`;
export const helmets = n => '★'.repeat(Math.max(0, Math.min(5, Math.round(n || 0)))).padEnd(5, '☆');

export function seed(R, salt = '') {
  let h = 2166136261; const s = [salt, R.phones, R.cash, R.seized, R.streak, Math.round(R.secs || 0), R.stars, R.cctv, R.street].join('|');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0;
}
const pick = (R, salt, list) => list[seed(R, salt) % list.length];
const where = R => R.street || 'Central London';

/** How the run went: 'idle' (time up, nothing) | 'clumsy' (nicked with nothing) | 'busted' | 'huge' | 'tiny' | 'fair' */
export function kind(R) {
  if (!R.phones) return R.busted ? 'clumsy' : 'idle';
  if (R.busted) return 'busted';
  return R.cash >= 40000 || R.phones >= 35 ? 'huge' : R.phones <= 2 ? 'tiny' : 'fair';
}

export const RANKS = [
  [0, 'Oyster Card Amateur', 'Tapped in. Achieved little. Tapped out.'],
  [1000, 'Pavement Nuisance', 'Subject of one stern letter to the council.'],
  [4000, 'Bus Lane Bandit', 'Known to the 38. Feared by the 73.'],
  [9000, 'Two-Wheeled Tea Leaf', 'Has a nickname. Did not choose it.'],
  [16000, 'Amber Gambler', 'Regards red as a suggestion.'],
  [26000, 'Cycle Superhighwayman', 'Stand and deliver. Then unlock it, please.'],
  [40000, 'The Artful Docker', 'Always returns the bike. Only the bike.'],
  [60000, 'Scourge of the Contactless', 'The City now pays in coins.'],
  [90000, 'Zone 1 Legend', 'Blue plaque pending. Handcuffs also pending.'],
];
export function rank(R) {
  let i = 0; while (i + 1 < RANKS.length && (R.cash || 0) >= RANKS[i + 1][0]) i++;
  const n = RANKS[i + 1]; return { i, title: RANKS[i][1], note: RANKS[i][2], next: n ? { title: n[1], need: n[0] - (R.cash || 0) } : null };
}

export function headline(R) {
  const st = where(R), n = count(R.phones, 'phone'), c = money(R.cash);
  return pick(R, 'head', {
    idle: ['Cyclist rides bike', 'Crime wave fails to wave', `Nothing happens on ${st}`, 'Local cyclist obeys law, baffles Met', 'Would-be thief enjoys nice ride'],
    clumsy: ['Nicked for nothing', 'Thief forgets to thieve', 'Empty-handed, now handcuffed', 'World’s worst criminal held'],
    busted: ['’Ello, ’ello, cell-o', 'Bike’d to rights', 'End of the cycle lane', 'Spoke too soon', `Pedal-pincher’s ${st} spree hits the brakes`, 'You’ve been disconnected'],
    tiny: ['Minor inconvenience rocks capital', `${st} briefly looks up`, 'Petty thief really quite petty', `${n} gone. London carries on`],
    fair: [`Lycra-less menace strikes ${st}`, `${n}, ${c}, zero remorse`, `${st} forced to talk to itself`, 'London looks up. Hates it', 'Hang up and ride', 'Wheely, wheely bad'],
    huge: ['The great phone robbery', 'Signal failure across all London', 'City rediscovers eye contact', `${n} gone! Families forced to chat`, 'No one knows what time it is'],
  }[kind(R)]);
}

export function strap(R) {
  const st = where(R), n = count(R.phones, 'phone'), c = money(R.cash);
  return ({
    idle: () => pick(R, 'strap', ['Police “almost disappointed”', `${count(Math.round((R.miles || 0) * 10) / 10, 'mile')}, no phones, lovely fresh air`, 'Victims come forward to say they are fine']),
    clumsy: () => pick(R, 'strap', [`Suspect stopped${R.by ? ' by ' + R.by : ''} with no phones and no explanation`, 'Officers find bag contains “a sandwich, mostly”']),
    busted: () => R.seized > 0 ? `${money(R.seized)} seized. ${n} going home. One bicycle helping with enquiries` : `${n} lifted, then one collar felt`,
    tiny: () => `${c} haul “barely worth the paperwork”, says paperwork`,
    fair: () => pick(R, 'strap', [`${n} worth ${c} vanish near ${st}`, `${c} haul leaves dozens looking at buildings`, `Police seek cyclist, ${n} and a way to ring anyone`]),
    huge: () => pick(R, 'strap', [`${c} haul: thousands see the sky for first time`, `${n} taken. Pubs report “conversation”`, `${c} gone as commuters read actual adverts`]),
  })[kind(R)]();
}

export function story(R) {
  const st = where(R), n = count(R.phones, 'phone');
  const lead = {
    idle: [`A cyclist spent ${clock(R.secs)} on ${st} yesterday and took nothing but the scenery.`, 'Detectives called it “the worst crime spree we have ever attended”. It has been filed under Cycling.'],
    clumsy: ['The suspect was apprehended before committing the crime, which officers described as “efficient”.', 'A search recovered no phones, one bell and a strong sense of embarrassment.'],
    busted: [`A cyclist who relieved London of ${n} has been stopped${R.by ? ' by ' + R.by : ''}.`, 'The suspect asked to make one phone call. There was a choice of handsets.'],
    tiny: [`${n[0].toUpperCase() + n.slice(1)} left ${st} by bicycle yesterday. The capital has vowed to go on.`, 'A vigil was held. Nobody could find it without a map.'],
    fair: [`Panic gripped ${st} as ${n} left at roughly twelve miles an hour.`, 'Witnesses were unable to film the incident, for reasons that became clear.'],
    huge: [`London fell silent last night after ${n} departed by hire bike.`, 'By teatime strangers had begun nodding at each other. The Mayor’s office has urged calm.'],
  }[kind(R)];
  const extra = [];
  if (R.streak >= 4) extra.push(`At one point ${R.streak} were taken in a row. An expert called it “rude, but rhythmic”.`);
  if (R.cctv >= 3) extra.push(`The suspect appears on ${R.cctv} cameras and is said to be “building a showreel”.`);
  if (R.dodged >= 2) extra.push(`${R.dodged} Londoners kept their phones by looking up. Scientists are studying them.`);
  if (R.stars >= 4 && !R.busted) extra.push('A large police response arrived promptly at where the bike had been.');
  if (!extra.length) extra.push(pick(R, 'extra', ['A pigeon was questioned and released.', 'The bicycle has been praised for its composure.', 'Rail replacement buses are not affected, or running.']));
  return [...lead, ...extra.slice(0, 2)];
}

export const inside = R => [0, 1, 2].map(i => { const l = [
  ['Weather: grey, with outbreaks of grey', 'Pigeon cleared of all charges', 'Pint now a two-signature purchase'],
  ['Northern line “still northern”', 'Man on bus plays own music to everyone', 'Escalator stood on, left. Suspect at large'],
  ['Your horoscope: look up', 'Property: cupboard, Zone 2, £1.4m', 'Crossword: 1 Across, 0 signal'],
][i]; return l[seed(R, 'in' + i) % l.length]; });

const WHO = ['Commuter, 34, now reading adverts', 'Tourist, lost since Tuesday', 'Product manager, unreachable, thriving', 'Student, 1% battery anyway', 'Finance professional, “closing a deal”', 'Influencer, briefly a person', 'Man at bus stop, still at bus stop'];
const FATE = ['Informed. Unable to reply.', 'Has met the neighbours.', 'Navigating by the Shard.', 'Told everyone in person. It took ages.'];

export function report(R) {
  const k = kind(R), rk = rank(R), h = seed(R, 'ref');
  const rows = [['Phones taken', String(R.phones || 0)], ['Proceeds kept', money(R.cash)]];
  if (R.seized > 0) rows.push(['Seized as evidence (half)', money(R.seized)]);
  rows.push(['Best yoink streak', R.streak > 1 ? R.streak + ' in a row' : 'None'], ['Time at large', clock(R.secs)], ['Distance fled', R.miles < .1 ? `${Math.round((R.miles || 0) * 1609 / 5) * 5} metres` : `${R.miles.toFixed(1)} miles`], ['Most wanted', helmets(R.stars)]);
  if (R.cctv) rows.push(['CCTV appearances', String(R.cctv)]); if (R.dodged) rows.push(['Victims who looked up', String(R.dodged)]);
  if (R.biggest) rows.push(['Biggest score', `${R.biggest.name}, ${money(R.biggest.value)} with bonuses`]);
  const haul = [...(R.haul || [])].sort((a, b) => b.value - a.value), top = haul.slice(0, 8), rest = haul.slice(8);
  if (rest.length) top.push({ name: 'Assorted others', value: rest.reduce((s, x) => s + x.value, 0), n: rest.reduce((s, x) => s + x.n, 0) });
  const w = seed(R, 'who');
  return {
    ref: `MP/${String(h % 9000 + 1000)}/YOINK`, scene: where(R), rank: rk, rows, haul: top,
    outcome: R.busted ? `Nicked${R.by ? ' by ' + R.by : ''}` : R.phones ? 'At large. Pedalling.' : 'No crime. No further questions.',
    quotes: (R.quotes || []).slice(0, 4).map((q, i) => ({ text: q, who: WHO[(w + i) % WHO.length], fate: FATE[(w + i) % FATE.length] })),
    noQuotes: R.phones ? 'Victims could not be reached by phone.' : 'No victims came forward. There weren’t any.',
    remarks: pick(R, 'rem', {
      idle: ['Suspect observed cycling considerately. Backup requested.', 'Followed suspect for some time. Pleasant route.'],
      clumsy: ['Suspect came quietly. Suspect did everything quietly.', 'Easiest one this year. Told the whole canteen.'],
      busted: ['Suspect said “it’s a fair cop”. It was. We checked.', 'Suspect tried to dock the bike first. Appreciated.', 'Bell was rung during arrest. Noted as aggravating.'],
      tiny: ['Form took longer than offence.', 'We have had worse from geese.'],
      fair: ['Gave chase. Lost suspect. Found nice coffee place.', 'Description circulated: bicycle, cyclist, smug.'],
      huge: ['Would ring for backup but, well.', 'Recommend we also get bikes.'],
    }[k]),
  };
}

export const PSA = ['Look up, London.', 'This game was brought to you by your screen time.'];

export function share(R, url = '') {
  const bits = [count(R.phones, 'phone'), money(R.cash)]; if (R.streak > 1) bits.push(`${R.streak} in a row`); bits.push(helmets(R.stars));
  return ['BORIS SNATCHES: Look Up, London!', `“${headline(R).toUpperCase()}”`, bits.join(' · '), `Rank: ${rank(R).title}${R.busted ? ' (nicked)' : ''}`, 'Look up, London.', url].filter(Boolean).join('\n');
}

export const TIPS = [
  'If you can see their eyes, they can see your bike.',
  'What’s in the bag isn’t yours until it’s unlocked. It isn’t then, either.',
  'Side streets have fewer cameras and better pubs.',
  'Chain your yoinks. Crashing ends the streak, and the paintwork.',
  'Tourists hold their phones up for you. Manners cost nothing.',
  'Can’t shake the police? Break line of sight, then act like a cyclist.',
  'Buses always win. Do not test this.',
];
export const tip = R => TIPS[Math.abs(Math.floor(+(R.runs ?? R.phones) || 0)) % TIPS.length];
