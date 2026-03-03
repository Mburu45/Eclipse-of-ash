const MAX_LEVEL = 100;
const MAX_SKILL_MASTERY = 5;
const SKILL_USES_PER_MASTERY = 20;
const MAX_MEDIKITS = 2;
const MEDIKIT_HEAL_RATIO = 0.4;
const COSMETIC_XP_CONVERSION_RATE = 10;

const SKILL_DEFINITIONS = {
  ash_slash: {
    manaCost: 15,
    baseMultiplier: 1.2,
    cooldown: 1,
    masteryScaling: 1,
  },
  void_bolt: {
    manaCost: 25,
    baseMultiplier: 1.7,
    cooldown: 2,
    masteryScaling: 1,
  },
  eclipse_rend: {
    manaCost: 40,
    baseMultiplier: 2.3,
    cooldown: 3,
    masteryScaling: 1,
  },
};

module.exports = {
  MAX_LEVEL,
  MAX_SKILL_MASTERY,
  SKILL_USES_PER_MASTERY,
  MAX_MEDIKITS,
  MEDIKIT_HEAL_RATIO,
  COSMETIC_XP_CONVERSION_RATE,
  SKILL_DEFINITIONS,
};
