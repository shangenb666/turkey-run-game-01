// Gobble & Bolt — tuning and palette in one place.
//
// The world is measured in metres and seconds. The turkey runs to the
// right at `speed`, the lane scrolls past it, and the Freedom Fence waits
// ESCAPE_DISTANCE metres from the farmhouse door. Everything a playtester
// might want to nudge — gravity, jump strength, how fast the farmer closes
// in after a crash — lives here rather than scattered through the code.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

// The lane: the ground line sits GROUND_Y up from the bottom of the view,
// and the camera keeps the turkey TURKEY_SCREEN_X of the way across.
export const GROUND_HEIGHT = 118;
export const TURKEY_SCREEN_X = 330;
export const PIXELS_PER_METRE = 46;

// Fixed-step simulation: the same step the screenshots are staged with, so
// a staged frame is a frame real play can produce.
export const STEP = 1 / 120;

// The run itself.
export const ESCAPE_DISTANCE = 1200; // metres to the Freedom Fence
export const START_SPEED = 7.2; // metres per second out of the farmhouse
export const TOP_SPEED = 13.5; // the turkey's legs give out here
export const SPEED_RAMP = 0.055; // extra m/s gained per second survived
export const GRAVITY = 30; // m/s^2, a plump bird falls fast
export const JUMP_VELOCITY = 11.4; // m/s off the ground
export const HOP_VELOCITY = 8.2; // the smaller mid-air second hop
export const FAST_FALL = 34; // extra m/s^2 while ducking in the air

// The turkey's shape, in metres: a standing bird is just under a metre
// tall; ducking folds it to a little over half that, which is exactly what
// slips under a carving knife.
export const TURKEY_WIDTH = 0.92;
export const TURKEY_HEIGHT = 0.98;
export const TURKEY_DUCK_HEIGHT = 0.56;

// The farmer: he starts FARMER_START_GAP metres behind. A clean-running
// turkey pulls away at FARMER_RECOVER per second up to FARMER_MAX_GAP; a
// crash lets him lunge FARMER_LUNGE metres closer. At gap 0 he has you.
export const FARMER_START_GAP = 24;
export const FARMER_MAX_GAP = 30;
export const FARMER_RECOVER = 0.55;
export const FARMER_LUNGE = 7.5;
export const START_FEATHERS = 3;
export const STUMBLE_SECONDS = 0.55; // slowed after a crash
export const STUMBLE_FACTOR = 0.45; // speed multiplier while stumbling
export const INVULNERABLE_SECONDS = 1.3; // grace after losing a feather

// Scoring: a point a metre, a cob is worth a short sprint, and escaping
// with the farmer far behind pays a bonus per metre of daylight.
export const CORN_POINTS = 25;
export const ESCAPE_BONUS_PER_METRE = 4;

// The HUD's control hint shows until the turkey has covered this many
// metres — by then the lane itself has taught the verbs.
export const HINT_DISTANCE = 130;

// Obstacles, in metres. An oven must be jumped; a hay bale is its shorter
// cousin; a carving knife flies at standing-head height and is ducked.
export const OVEN = { width: 1.05, height: 1.12 };
export const BALE = { width: 1.15, height: 0.58 };
export const KNIFE = { width: 0.78, height: 0.22, flyHeight: 0.78, speed: 6.5 };
export const CORN = { width: 0.42, height: 0.5 };

// Palette: late-afternoon farm light, all flat shapes, no images.
export const COLOURS = {
  skyTop: '#7ec8e3',
  skyBottom: '#f7d9a0',
  sun: '#ffdf6b',
  hillFar: '#9dbb7a',
  hillNear: '#77a355',
  grass: '#5d9242',
  grassDark: '#4c7a35',
  dirt: '#a4713f',
  dirtDark: '#8a5a30',
  fence: '#8a5a30',
  barn: '#b0483a',
  barnRoof: '#7d3226',
  turkeyBody: '#f3ede2',
  turkeyShade: '#d9cfba',
  turkeyTail: '#8a5a30',
  turkeyTailTip: '#e8b64c',
  wattle: '#d23b2e',
  beak: '#f2a03c',
  farmerShirt: '#c94f38',
  farmerOveralls: '#3e6394',
  farmerSkin: '#eec39a',
  farmerHat: '#e8c96a',
  oven: '#3d3a38',
  ovenGlow: '#ff7a26',
  knifeBlade: '#cfd6dd',
  knifeHandle: '#6b4226',
  corn: '#f7c948',
  cornHusk: '#5d9242',
  ink: '#2b1a12',
  paper: '#fff6e3',
  accent: '#e2572b',
};
