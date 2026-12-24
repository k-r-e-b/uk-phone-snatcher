// Who is standing about, what is in their hand, and what they shout when it is no longer there.
// value: pounds. p: share. heat: how much of a star the snatch costs you.
export const ROLES = {
  scroller: { name: 'Pavement Scroller', heat: .22, loot: [['Cracked Android', 45, 3], ['iPhone 15, cracked', 380, 3], ['Brick of a 2017 iPhone', 60, 2], ['Pixel 9', 520, 2], ['iPhone 16 Pro Max', 1199, 1], ['Nokia 3310', 3, .7]], shout: ['OI!', 'BRUV!', 'I HADN’T BACKED UP!', 'I WAS WATCHING THAT!', 'NOT THE IPHONE!', 'CALL 999! …OH WAIT', 'IT’S ON CONTRACT!', 'I’M TWEETING ABOUT THIS! …HOW?', 'MY GROUP CHAT!', 'THAT’S GOT MY RAILCARD ON IT!'] },
  bus: { name: 'Bus Stop Commuter', heat: .18, loot: [['iPhone SE', 210, 3], ['Cracked Android', 45, 3], ['Galaxy S24', 610, 2], ['iPhone 14', 430, 2], ['Brick of a 2017 iPhone', 60, 1]], shout: ['MY TRAIN TICKETS!', 'THE APP SAID 2 MINUTES!', 'HOW DO I TAP IN NOW?!', 'I WAS TRACKING THE 38!', 'MY OYSTER’S ON THAT!', 'BLIMEY!'] },
  zebra: { name: 'Zebra Crossing Zombie', heat: .26, loot: [['iPhone 15', 540, 3], ['Galaxy A55', 240, 3], ['Pixel 8a', 330, 2], ['iPhone 16 Pro', 999, 1]], shout: ['I WAS ON A STREAK!', 'MY DUOLINGO!', '400 DAYS OF SPANISH!', 'DIOS MÍO!', 'I HAD RIGHT OF WAY!', 'THE OWL WILL KILL ME!'] },
  tourist: { name: 'Oxford Street Tourist', heat: .26, loot: [['iPhone 16 Pro Max', 1199, 3], ['Samsung Fold', 1799, 1.4], ['Selfie Stick (phone attached)', 850, 3], ['iPhone 15 Pro', 760, 2]], shout: ['MY INSTAGRAM STORY!', 'MY BIG BEN PICTURES!', 'I THOUGHT THIS WAS NOTTING HILL!', 'IS THIS THE TOUR?', 'BUT I’M ON HOLIDAY!', '400 PHOTOS OF A BUS!'] },
  bro: { name: 'Finance Bro', heat: .28, loot: [['Work Phone (Slack open)', 300, 4], ['iPhone 16 Pro Max', 1199, 2], ['Second Work Phone', 320, 1.4], ['Samsung Fold', 1799, .8]], shout: ['MY SLACK!', 'I WAS CLOSING A DEAL!', 'LET’S TAKE THIS OFFLINE!', 'MY CRYPTO!', 'THAT’S A SACKABLE OFFENCE!', 'I’LL CIRCLE BACK TO YOU!'] },
  local: { name: 'Alert Local', heat: .32, loot: [['iPhone 16', 799, 3], ['Galaxy S25 Ultra', 1150, 1.5], ['Burner Phone', 15, 1]], shout: ['EVERY. SINGLE. WEEK.', 'I LOOKED DOWN FOR ONE SECOND!', 'I MOVED FROM HACKNEY FOR THIS?', 'THAT’S MY THIRD THIS YEAR!'] },
  influencer: { name: 'Influencer (LIVE)', heat: 1.2, loot: [['Ring-lit iPhone (LIVE, 41k watching)', 2400, 1]], shout: ['CHAT, ARE YOU SEEING THIS?!', 'SMASH LIKE AND CALL THE POLICE!', 'THIS IS SUCH GOOD CONTENT!', 'GUYS I’M LITERALLY SHAKING!'] },
};
/** What goes on in a head that is looking down. */
export const THOUGHTS = {
  scroller: ['just one more reel…', 'ooh, a capybara', 'he’s typing. he’s stopped typing', 'who’s Karen’s new bloke?', 'low battery. bit like me'],
  bus: ['due… due… due…', '38: 2 min. liar', 'could’ve walked it'], zebra: ['day 401 of Spanish', 'they’ll stop. probably', 'el gato bebe leche'],
  tourist: ['is that the Big Ben?', 'this is Paris, yes?', 'map says I’m in the river'], bro: ['just replying-all…', 'circling back…', 'crypto’s only resting', 'let’s park that'],
  local: ['nearly home. eyes up', 'not again. not this year'], influencer: ['say hi to chat!', '41k and no cyclists'],
};
export const NOT_TODAY = ['NOT TODAY, BRUV', 'I’M FROM CROYDON, MATE', 'NICE TRY, SUNSHINE', 'I SAW THE POSTERS!', 'JOG ON!'];
export const BUMPED = ['MIND THE PAVEMENT!', 'CYCLISTS!', 'I’LL WRITE TO THE COUNCIL!', 'OOF!', 'USE THE CYCLE LANE!'];
export const POLICE = { bobby: ['OI! STOP!', 'MIND HOW YOU GO!', 'I’M ON 9 STONE OF KIT!', 'EVENING ALL!'], bike: ['PULL OVER, SUNSHINE!', 'I DID MY CYCLING PROFICIENCY!'], car: ['YOU’RE NICKED!'] };
/** Specials that need more than a price. */
export const NOTE = { 'Nokia 3310': 'INDESTRUCTIBLE. RESPECT.', 'Brick of a 2017 iPhone': 'IT’S GOT 4% BATTERY', 'Work Phone (Slack open)': '147 UNREAD', 'Second Work Phone': 'HE HAS TWO', 'Burner Phone': 'TAKES ONE TO KNOW ONE', 'Cracked Android': 'MOSTLY CRACK' };
export const pick = (L, r) => L[Math.min(L.length - 1, Math.floor(r * L.length))];
/** One phone for this sort of person; r is 0..1. */
export function phoneOf(role, r) { const L = ROLES[role].loot; let q = r * L.reduce((a, l) => a + l[2], 0); for (const l of L) if ((q -= l[2]) <= 0) return { name: l[0], value: l[1] }; return { name: L[0][0], value: L[0][1] }; }
/** Streak to multiplier. */
export const multOf = n => (n >= 20 ? 5 : n >= 12 ? 4 : n >= 7 ? 3 : n >= 3 ? 2 : 1);
