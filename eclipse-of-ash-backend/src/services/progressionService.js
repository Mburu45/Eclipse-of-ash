const {
  COSMETIC_XP_CONVERSION_RATE,
  MAX_LEVEL,
} = require("../utils/constants");

const xpRequired = (level) => 100 + level * 20;

const applyXpGain = (character, xpGain) => {
  let remainingXp = Math.max(0, xpGain);
  character.xp += remainingXp;

  while (character.level < MAX_LEVEL) {
    const required = xpRequired(character.level);
    if (character.xp < required) {
      break;
    }

    character.xp -= required;
    character.level += 1;
    character.maxHp += 12;
    character.hp = character.maxHp;
    character.maxMana += 8;
    character.mana = character.maxMana;
    character.attack += 3;
    character.defense += 2;
  }

  if (character.level >= MAX_LEVEL) {
    remainingXp = character.xp;
    const gainedCosmeticPoints = Math.floor(
      remainingXp / COSMETIC_XP_CONVERSION_RATE
    );
    character.cosmetics.cosmeticPoints += gainedCosmeticPoints;
    character.xp = remainingXp % COSMETIC_XP_CONVERSION_RATE;
  }
};

module.exports = {
  xpRequired,
  applyXpGain,
};
