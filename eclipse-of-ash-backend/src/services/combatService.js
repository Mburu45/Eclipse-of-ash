const {
  MAX_SKILL_MASTERY,
  SKILL_USES_PER_MASTERY,
  SKILL_DEFINITIONS,
} = require("../utils/constants");
const AppError = require("../utils/errors");

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const calculateDamage = (attack, defense, skillMultiplier) => {
  const safeAttack = Math.max(0, attack);
  const safeDefense = Math.max(0, defense);
  const safeMultiplier = Math.max(0, skillMultiplier);

  const baseDamage = safeAttack * safeMultiplier;
  const mitigation = safeDefense / (safeDefense + 150);
  const rawDamage = baseDamage * (1 - mitigation);
  return Math.max(0, Math.floor(rawDamage));
};

const getMasteryBonus = (masteryLevel, mode) => {
  const level = clamp(masteryLevel || 1, 1, MAX_SKILL_MASTERY);
  const perLevel = mode === "pvp" ? 0.02 : 0.05;
  return 1 + (level - 1) * perLevel;
};

const computeSkillMultiplier = (skillName, masteryLevel, mode) => {
  const skill = SKILL_DEFINITIONS[skillName];
  if (!skill) {
    throw new AppError("Unknown skill", 400);
  }

  const masteryBonus = getMasteryBonus(masteryLevel, mode);
  return skill.baseMultiplier * masteryBonus;
};

const applyDamage = (currentHp, damage) => Math.max(0, currentHp - Math.max(0, damage));

const decrementCooldowns = (cooldowns) => {
  const next = {};

  Object.entries(cooldowns || {}).forEach(([skillName, value]) => {
    next[skillName] = Math.max(0, (value || 0) - 1);
  });

  return next;
};

const processSkillProgression = (skill) => {
  const usageCount = (skill.usageCount || 0) + 1;
  const masteryLevel = Math.min(
    MAX_SKILL_MASTERY,
    1 + Math.floor(usageCount / SKILL_USES_PER_MASTERY)
  );

  return {
    ...skill,
    usageCount,
    masteryLevel,
  };
};

module.exports = {
  clamp,
  calculateDamage,
  applyDamage,
  decrementCooldowns,
  processSkillProgression,
  computeSkillMultiplier,
};
