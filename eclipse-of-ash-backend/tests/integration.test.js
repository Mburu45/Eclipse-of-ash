const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../src/app");
const connectDb = require("../src/config/db");
const User = require("../src/models/User");
const Character = require("../src/models/Character");
const PvpMatch = require("../src/models/PvpMatch");
const PveBattle = require("../src/models/PveBattle");

jest.setTimeout(60000);

const registerAndLogin = async (payload) => {
  const res = await request(app).post("/api/auth/register").send(payload);
  return res.body.token;
};

describe("Eclipse of Ash backend integration", () => {
  let mongoServer;

  beforeAll(async () => {
    process.env.JWT_SECRET = "test-secret-key";
    mongoServer = await MongoMemoryServer.create();
    process.env.MONGO_URI = mongoServer.getUri();
    await connectDb();
  });

  afterEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Character.deleteMany({}),
      PvpMatch.deleteMany({}),
      PveBattle.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  test("register creates a user and owned character", async () => {
    const registerResponse = await request(app).post("/api/auth/register").send({
      username: "ashenone",
      email: "ashenone@example.com",
      password: "StrongPass123",
    });

    expect(registerResponse.status).toBe(201);
    expect(registerResponse.body.token).toBeDefined();

    const meResponse = await request(app)
      .get("/api/character")
      .set("Authorization", `Bearer ${registerResponse.body.token}`);

    expect(meResponse.status).toBe(200);
    expect(meResponse.body.character.level).toBe(1);
    expect(meResponse.body.character.userId).toBeDefined();
  });

  test("pve start + move processes combat on backend", async () => {
    const token = await registerAndLogin({
      username: "pvehero",
      email: "pvehero@example.com",
      password: "StrongPass123",
    });

    const start = await request(app)
      .post("/api/battle/pve/start")
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(start.status).toBe(201);
    expect(start.body.battle.status).toBe("active");

    const move = await request(app)
      .post("/api/battle/pve/move")
      .set("Authorization", `Bearer ${token}`)
      .send({ skillName: "ash_slash" });

    expect(move.status).toBe(200);
    expect(move.body.battle.battleLog.length).toBeGreaterThan(1);
    expect(["active", "finished"]).toContain(move.body.battle.status);
  });

  test("pvp requires acceptance and enforces turn ownership", async () => {
    const token1 = await registerAndLogin({
      username: "duelist1",
      email: "duelist1@example.com",
      password: "StrongPass123",
    });
    const token2 = await registerAndLogin({
      username: "duelist2",
      email: "duelist2@example.com",
      password: "StrongPass123",
    });

    const user2 = await User.findOne({ email: "duelist2@example.com" });
    const char2 = await Character.findOne({ userId: user2._id });

    const create = await request(app)
      .post("/api/battle/pvp/create")
      .set("Authorization", `Bearer ${token1}`)
      .send({ opponentCharacterId: String(char2._id) });

    expect(create.status).toBe(201);
    expect(create.body.match.status).toBe("pending");

    const matchId = String(create.body.match._id);

    const moveBeforeAccept = await request(app)
      .post("/api/battle/pvp/move")
      .set("Authorization", `Bearer ${token1}`)
      .send({ matchId, skillName: "ash_slash" });

    expect(moveBeforeAccept.status).toBe(400);
    expect(moveBeforeAccept.body.message).toMatch(/not been accepted/i);

    const accept = await request(app)
      .post("/api/battle/pvp/accept")
      .set("Authorization", `Bearer ${token2}`)
      .send({ matchId });

    expect(accept.status).toBe(200);
    expect(accept.body.match.status).toBe("active");

    const validMove = await request(app)
      .post("/api/battle/pvp/move")
      .set("Authorization", `Bearer ${token1}`)
      .send({ matchId, skillName: "ash_slash" });

    expect(validMove.status).toBe(200);
    expect(validMove.body.match.battleLog.length).toBe(1);

    const outOfTurnMove = await request(app)
      .post("/api/battle/pvp/move")
      .set("Authorization", `Bearer ${token1}`)
      .send({ matchId, skillName: "ash_slash" });

    expect(outOfTurnMove.status).toBe(400);
    expect(outOfTurnMove.body.message).toMatch(/not your turn/i);
  });
});
