import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { MongoClient } from "mongodb";

const hasRequiredEnv = Boolean(
  process.env.MONGODB_URI &&
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

const describeMongo = hasRequiredEnv ? describe : describe.skip;

describeMongo("MongoDB Connection", () => {
  let client: MongoClient | null = null;

  beforeAll(async () => {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      throw new Error("MONGODB_URI environment variable is not set");
    }
    client = new MongoClient(mongoUri);
  });

  afterAll(async () => {
    if (client) {
      await client.close();
    }
  });

  it("should successfully connect to MongoDB", async () => {
    if (!client) {
      throw new Error("MongoDB client not initialized");
    }

    await client.connect();
    const admin = client.db("admin");
    const result = await admin.command({ ping: 1 });

    expect(result).toBeDefined();
    expect(result.ok).toBe(1);
  }, { timeout: 15000 });

  it("should have required environment variables", () => {
    expect(process.env.MONGODB_URI).toBeDefined();
    expect(process.env.CLOUDINARY_CLOUD_NAME).toBeDefined();
    expect(process.env.CLOUDINARY_API_KEY).toBeDefined();
    expect(process.env.CLOUDINARY_API_SECRET).toBeDefined();
  });

  it("should validate Cloudinary credentials format", () => {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    expect(cloudName).toBeTruthy();
    expect(cloudName).toMatch(/^[a-z0-9]+$/i);
    expect(apiKey).toBeTruthy();
    expect(apiKey).toMatch(/^\d+$/);
    expect(apiSecret).toBeTruthy();
    expect(apiSecret?.length).toBeGreaterThan(10);
  });
});
