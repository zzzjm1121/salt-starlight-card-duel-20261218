// Card catalogue for Salt & Starlight. Four suits, each with its own job:
// Salt defends, Star strikes, Tide cycles, Ember burns over time.

export const SUITS = {
  salt:  { name: 'Salt',  icon: '◈', color: '#7fe3d4', deep: '#0e4f4a', combo: '+3 Shield' },
  star:  { name: 'Star',  icon: '★', color: '#ffd97a', deep: '#6b4d08', combo: '+2 next hit' },
  tide:  { name: 'Tide',  icon: '≋', color: '#7ab8ff', deep: '#123a6e', combo: 'Draw 1' },
  ember: { name: 'Ember', icon: '♨', color: '#ff9a6b', deep: '#6e2410', combo: '+1 Burn' },
};

// fx fields: dmg, pierce, shield, heal, draw, energy, burn, weaken
export const CARDS = {
  // ---- Salt: walls, wards, mending brine ----
  salt_ward:       { suit: 'salt', cost: 0, name: 'Salt Ward',       fx: { shield: 3 },            text: 'Gain 3 Shield.',                 flavor: 'A pinch against the dark.' },
  brine_wall:      { suit: 'salt', cost: 1, name: 'Brine Wall',      fx: { shield: 6 },            text: 'Gain 6 Shield.',                 flavor: 'The sea remembers every shore.' },
  salt_rebuke:     { suit: 'salt', cost: 1, name: 'Salt Rebuke',     fx: { dmg: 3, shield: 3 },    text: 'Deal 3. Gain 3 Shield.',         flavor: 'Sting, then stand.' },
  briny_mend:      { suit: 'salt', cost: 2, name: 'Briny Mend',      fx: { heal: 6, shield: 2 },   text: 'Heal 6. Gain 2 Shield.',         flavor: 'Old sailors swear by it.' },
  crystal_bulwark: { suit: 'salt', cost: 2, name: 'Crystal Bulwark', fx: { shield: 10 },           text: 'Gain 10 Shield.',                flavor: 'Grown, not built.' },
  // ---- Star: bright, direct, unanswerable ----
  star_shard:      { suit: 'star', cost: 0, name: 'Star Shard',      fx: { dmg: 3 },               text: 'Deal 3 damage.',                 flavor: 'It fell a long way to meet you.' },
  starlance:       { suit: 'star', cost: 1, name: 'Starlance',       fx: { dmg: 4, pierce: true }, text: 'Deal 4. Pierces Shield.',        flavor: 'Light does not knock.' },
  guiding_star:    { suit: 'star', cost: 1, name: 'Guiding Star',    fx: { dmg: 3, draw: 1 },      text: 'Deal 3. Draw 1.',                flavor: 'Follow it, briefly.' },
  falling_star:    { suit: 'star', cost: 2, name: 'Falling Star',    fx: { dmg: 8 },               text: 'Deal 8 damage.',                 flavor: 'Make a wish. Quickly.' },
  nova_bloom:      { suit: 'star', cost: 3, name: 'Nova Bloom',      fx: { dmg: 11, weaken: 3 },   text: 'Deal 11. Weaken foe by 3.',      flavor: 'A flower that ends gardens.' },
  // ---- Tide: tempo, cards, energy ----
  moon_tide:       { suit: 'tide', cost: 0, name: 'Moon Tide',       fx: { energy: 1 },            text: 'Gain 1 Energy.',                 flavor: 'The moon pulls; you answer.' },
  undertow:        { suit: 'tide', cost: 1, name: 'Undertow',        fx: { dmg: 3, draw: 1 },      text: 'Deal 3. Draw 1.',                flavor: 'The quiet pull wins.' },
  still_pool:      { suit: 'tide', cost: 1, name: 'Still Pool',      fx: { heal: 4, draw: 1 },     text: 'Heal 4. Draw 1.',                flavor: 'Rest where the stars double.' },
  tidal_surge:     { suit: 'tide', cost: 2, name: 'Tidal Surge',     fx: { dmg: 5, energy: 1 },    text: 'Deal 5. Gain 1 Energy.',         flavor: 'Arrive all at once.' },
  deep_current:    { suit: 'tide', cost: 2, name: 'Deep Current',    fx: { draw: 3 },              text: 'Draw 3 cards.',                  flavor: 'Everything drifts to you.' },
  // ---- Ember: slow fire, big finish ----
  cinder_toss:     { suit: 'ember', cost: 0, name: 'Cinder Toss',    fx: { dmg: 2, burn: 1 },      text: 'Deal 2. Apply 1 Burn.',          flavor: 'Small spark, long memory.' },
  ember_brand:     { suit: 'ember', cost: 1, name: 'Ember Brand',    fx: { dmg: 3, burn: 2 },      text: 'Deal 3. Apply 2 Burn.',          flavor: 'It signs its work.' },
  furnace_heart:   { suit: 'ember', cost: 2, name: 'Furnace Heart',  fx: { burn: 3, shield: 4 },   text: 'Apply 3 Burn. Gain 4 Shield.',   flavor: 'Warmth with teeth.' },
  wildfire:        { suit: 'ember', cost: 3, name: 'Wildfire',       fx: { dmg: 7, burn: 2 },      text: 'Deal 7. Apply 2 Burn.',          flavor: 'The horizon catches.' },
};

export const PLAYER_DECK = [
  'salt_ward', 'salt_ward', 'brine_wall', 'brine_wall', 'salt_rebuke', 'briny_mend', 'crystal_bulwark',
  'star_shard', 'star_shard', 'starlance', 'guiding_star', 'falling_star', 'nova_bloom',
  'moon_tide', 'undertow', 'undertow', 'still_pool', 'tidal_surge', 'deep_current',
  'cinder_toss', 'cinder_toss', 'ember_brand', 'furnace_heart', 'wildfire',
];

export const AI_DECKS = {
  calm: [
    'salt_ward', 'salt_ward', 'brine_wall', 'salt_rebuke', 'briny_mend',
    'star_shard', 'star_shard', 'guiding_star', 'starlance',
    'moon_tide', 'undertow', 'still_pool', 'deep_current',
    'cinder_toss', 'cinder_toss', 'ember_brand',
    'salt_ward', 'star_shard', 'undertow', 'brine_wall',
    'cinder_toss', 'guiding_star', 'falling_star', 'ember_brand',
  ],
  brisk: [...PLAYER_DECK],
  tempest: [
    'salt_ward', 'brine_wall', 'brine_wall', 'salt_rebuke', 'crystal_bulwark', 'briny_mend',
    'star_shard', 'starlance', 'starlance', 'guiding_star', 'falling_star', 'falling_star', 'nova_bloom',
    'moon_tide', 'undertow', 'undertow', 'tidal_surge', 'deep_current',
    'cinder_toss', 'ember_brand', 'ember_brand', 'furnace_heart', 'wildfire', 'wildfire',
  ],
};

export const DIFFICULTIES = {
  calm:    { label: 'Calm',    aiHp: 31, blurb: 'A gentle tide. Learn the suits.' },
  brisk:   { label: 'Brisk',   aiHp: 30, blurb: 'An even duel under bright stars.' },
  tempest: { label: 'Tempest', aiHp: 32, blurb: 'The storm brought its best deck.' },
};
