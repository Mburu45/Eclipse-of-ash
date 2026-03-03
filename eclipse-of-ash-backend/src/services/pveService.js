const Character = require("../models/Character");
const PveBattle = require("../models/PveBattle");
const AppError = require("../utils/errors");
const { SKILL_DEFINITIONS } = require("../utils/constants");
const {
  applyDamage,
  calculateDamage,
  clamp,
  computeSkillMultiplier,
  processSkillProgression,
} = require("./combatService");
const { applyXpGain } = require("./progressionService");

const ENEMY_NAMES = [
  "Ashborn Wretch",
  "Cinder Warden",
  "Dusk Ravager",
  "Hollow Revenant",
];

const randomInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const buildEnemy = (playerLevel) => {
  const levelVariance = randomInt(-1, 2);
  const level = Math.max(1, playerLevel + levelVariance);
  const maxHp = 90 + level * randomInt(16, 22);
  const attack = 10 + level * randomInt(2, 4);
  const defense = 6 + level * randomInt(2, 3);

  return {
    name: ENEMY_NAMES[randomInt(0, ENEMY_NAMES.length - 1)],
    level,
    hp: maxHp,
    maxHp,
    mana: 0,
    maxMana: 0,
    attack,
    defense,
  };
};

const getCharacterByUserId = async (userId) => {
  const character = await Character.findOne({ userId });
  if (!character) {
    throw new AppError("Character not found", 404);
  }

  return character;
};

const startPveBattle = async (userId) => {
  const character = await getCharacterByUserId(userId);
  const existing = await PveBattle.findOne({ userId, status: "active" });

  if (existing) {
    return existing;
  }

  const battle = await PveBattle.create({
    userId,
    enemy: buildEnemy(character.level),
    battleLog: ["A hostile enemy emerges from the ashstorm."],
    status: "active",
  });

  return battle;
};

const executePveTurn = async (userId, skillName) => {
  const character = await getCharacterByUserId(userId);
  const battle = await PveBattle.findOne({ userId, status: "active" });

  if (!battle) {
    throw new AppError("No active PvE battle. Start one first.", 404);
  }

  const skillIndex = character.skills.findIndex((s) => s.name === skillName);
  if (skillIndex === -1) {
    throw new AppError("Skill not learned", 400);
  }

  const skillMeta = SKILL_DEFINITIONS[skillName];

  if (character.hp <= 0) {
    throw new AppError("Character is defeated. Respawn first.", 400);
  }

  character.skills.forEach((skill) => {
    skill.cooldownRemaining = Math.max(0, skill.cooldownRemaining - 1);
  });

  const masterySkill = character.skills[skillIndex];
  if (masterySkill.cooldownRemaining > 0) {
    throw new AppError("Skill is on cooldown", 400);
  }

  if (character.mana < skillMeta.manaCost) {
    throw new AppError("Not enough mana", 400);
  }

  const multiplier = computeSkillMultiplier(
    skillName,
    masterySkill.masteryLevel,
    "pve"
  );
  const playerDamage = calculateDamage(
    character.attack,
    battle.enemy.defense,
    multiplier
  );

  battle.enemy.hp = applyDamage(battle.enemy.hp, playerDamage);
  character.mana = clamp(character.mana - skillMeta.manaCost, 0, character.maxMana);
  const progressed = processSkillProgression({
    name: masterySkill.name,
    masteryLevel: masterySkill.masteryLevel,
    usageCount: masterySkill.usageCount,
  });
  masterySkill.masteryLevel = progressed.masteryLevel;
  masterySkill.usageCount = progressed.usageCount;
  masterySkill.cooldownRemaining = skillMeta.cooldown;

  battle.battleLog.push(
    `You cast ${skillName} and deal ${playerDamage} damage to ${battle.enemy.name}.`
  );

  if (battle.enemy.hp <= 0) {
    const xpReward = 55 + battle.enemy.level * 15;
    const goldReward = 20 + battle.enemy.level * 10;

    applyXpGain(character, xpReward);
    character.gold += goldReward;
    battle.status = "finished";
    battle.battleLog.push(
      `Victory. Rewards: ${xpReward} XP and ${goldReward} gold.`
    );

    await Promise.all([character.save(), battle.save()]);
    return { battle, victory: true };
  }

  const enemyDamage = calculateDamage(
    battle.enemy.attack,
    character.defense,
    1
  );
  character.hp = applyDamage(character.hp, enemyDamage);
  battle.battleLog.push(
    `${battle.enemy.name} retaliates for ${enemyDamage} damage.`
  );

  if (character.hp <= 0) {
    const respawnHp = Math.max(1, Math.floor(character.maxHp * 0.5));
    const goldPenalty = Math.min(character.gold, 15);

    character.hp = respawnHp;
    character.mana = character.maxMana;
    character.gold -= goldPenalty;
    battle.status = "finished";
    battle.battleLog.push(
      `Defeat. You respawn with ${respawnHp} HP and lose ${goldPenalty} gold.`
    );
  }

  await Promise.all([character.save(), battle.save()]);
  return { battle, victory: false };
};

module.exports = {
  startPveBattle,
  executePveTurn,
};
