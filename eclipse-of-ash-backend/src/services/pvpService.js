const Character = require("../models/Character");
const PvpMatch = require("../models/PvpMatch");
const AppError = require("../utils/errors");
const { SKILL_DEFINITIONS } = require("../utils/constants");
const {
  applyDamage,
  calculateDamage,
  clamp,
  computeSkillMultiplier,
  decrementCooldowns,
} = require("./combatService");

const getUserCharacter = async (userId) => {
  const character = await Character.findOne({ userId });
  if (!character) {
    throw new AppError("Character not found", 404);
  }
  return character;
};

const getSkillStateFromCharacter = (character, skillName) => {
  const skill = character.skills.find((item) => item.name === skillName);
  if (!skill) {
    throw new AppError("Skill not learned", 400);
  }
  return skill;
};

const createPvpMatch = async (userId, opponentCharacterId) => {
  const playerCharacter = await getUserCharacter(userId);
  const opponent = await Character.findById(opponentCharacterId);

  if (!opponent) {
    throw new AppError("Opponent character not found", 404);
  }

  if (playerCharacter._id.equals(opponent._id)) {
    throw new AppError("Cannot create PvP match against yourself", 400);
  }

  const match = await PvpMatch.create({
    player1: playerCharacter._id,
    player2: opponent._id,
    player1State: {
      hp: playerCharacter.maxHp,
      mana: playerCharacter.maxMana,
      skillCooldowns: {},
    },
    player2State: {
      hp: opponent.maxHp,
      mana: opponent.maxMana,
      skillCooldowns: {},
    },
    currentTurn: "player1",
    status: "pending",
  });

  return match;
};

const acceptPvpMatch = async (matchId, userId) => {
  const character = await getUserCharacter(userId);
  const match = await PvpMatch.findById(matchId);

  if (!match) {
    throw new AppError("Match not found", 404);
  }

  if (!match.player2.equals(character._id)) {
    throw new AppError("Only invited opponent can accept this match", 403);
  }

  if (match.status === "finished") {
    throw new AppError("Match is already finished", 400);
  }

  if (match.status === "active") {
    return match;
  }

  match.status = "active";
  match.acceptedAt = new Date();
  await match.save();
  return match;
};

const getPvpMatch = async (matchId, userId) => {
  const character = await getUserCharacter(userId);
  const match = await PvpMatch.findById(matchId)
    .populate("player1", "userId level attack defense skills")
    .populate("player2", "userId level attack defense skills");

  if (!match) {
    throw new AppError("Match not found", 404);
  }

  const isParticipant =
    match.player1._id.equals(character._id) || match.player2._id.equals(character._id);
  if (!isParticipant) {
    throw new AppError("Not authorized to view this match", 403);
  }

  return match;
};

const processPvpMove = async (matchId, userId, skillName) => {
  const actorCharacter = await getUserCharacter(userId);
  const match = await PvpMatch.findById(matchId)
    .populate("player1", "attack defense maxHp maxMana skills")
    .populate("player2", "attack defense maxHp maxMana skills");

  if (!match) {
    throw new AppError("Match not found", 404);
  }

  if (match.status === "pending") {
    throw new AppError("Match has not been accepted yet", 400);
  }

  if (match.status === "finished") {
    throw new AppError("Match is already finished", 400);
  }

  const actorKey = match.player1._id.equals(actorCharacter._id) ? "player1" : "player2";
  const targetKey = actorKey === "player1" ? "player2" : "player1";

  if (!match.player1._id.equals(actorCharacter._id) && !match.player2._id.equals(actorCharacter._id)) {
    throw new AppError("Not authorized for this match", 403);
  }

  if (match.currentTurn !== actorKey) {
    throw new AppError("Not your turn", 400);
  }

  const actorModel = match[actorKey];
  const targetModel = match[targetKey];
  const actorState = match[`${actorKey}State`].toObject();
  const targetState = match[`${targetKey}State`].toObject();

  actorState.skillCooldowns = decrementCooldowns(actorState.skillCooldowns);
  targetState.skillCooldowns = decrementCooldowns(targetState.skillCooldowns);

  const skillMeta = SKILL_DEFINITIONS[skillName];
  if (!skillMeta) {
    throw new AppError("Invalid skill", 400);
  }

  const ownedSkill = getSkillStateFromCharacter(actorModel, skillName);
  const activeCooldown = actorState.skillCooldowns[skillName] || 0;
  if (activeCooldown > 0) {
    throw new AppError("Skill is on cooldown", 400);
  }

  if (actorState.mana < skillMeta.manaCost) {
    throw new AppError("Not enough mana", 400);
  }

  const multiplier = computeSkillMultiplier(skillName, ownedSkill.masteryLevel, "pvp");
  const damage = calculateDamage(actorModel.attack, targetModel.defense, multiplier);
  targetState.hp = applyDamage(targetState.hp, damage);
  actorState.mana = clamp(actorState.mana - skillMeta.manaCost, 0, actorModel.maxMana);
  actorState.skillCooldowns[skillName] = skillMeta.cooldown;

  match[`${actorKey}State`].hp = actorState.hp;
  match[`${actorKey}State`].mana = actorState.mana;
  match[`${actorKey}State`].skillCooldowns = actorState.skillCooldowns;
  match[`${targetKey}State`].hp = targetState.hp;
  match[`${targetKey}State`].mana = targetState.mana;
  match[`${targetKey}State`].skillCooldowns = targetState.skillCooldowns;

  match.battleLog.push({
    turn: match.turnCount,
    actor: actorKey,
    action: skillName,
    damage,
    targetHp: targetState.hp,
  });

  if (targetState.hp <= 0) {
    match.status = "finished";
    match.winner = actorModel._id;
  } else {
    match.currentTurn = targetKey;
    match.turnCount += 1;
  }

  const playerSkillIndex = actorCharacter.skills.findIndex((skill) => skill.name === skillName);
  if (playerSkillIndex >= 0) {
    actorCharacter.skills[playerSkillIndex].usageCount += 1;
    actorCharacter.skills[playerSkillIndex].masteryLevel = Math.min(
      5,
      1 + Math.floor(actorCharacter.skills[playerSkillIndex].usageCount / 20)
    );
    await actorCharacter.save();
  }

  await match.save();
  return match;
};

module.exports = {
  createPvpMatch,
  acceptPvpMatch,
  getPvpMatch,
  processPvpMove,
};
