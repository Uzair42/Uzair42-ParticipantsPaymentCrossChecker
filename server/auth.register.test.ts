import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";
import { COOKIE_NAME, ONE_YEAR_MS } from "../shared/const";

const {
  getUserByEmailMock,
  upsertUserMock,
  hashMock,
  createSessionTokenMock,
} = vi.hoisted(() => ({
  getUserByEmailMock: vi.fn(),
  upsertUserMock: vi.fn(),
  hashMock: vi.fn(),
  createSessionTokenMock: vi.fn(),
}));

vi.mock("./mongodb", async () => {
  const actual = await vi.importActual<typeof import("./mongodb")>("./mongodb");
  return {
    ...actual,
    getUserByEmail: getUserByEmailMock,
    upsertUser: upsertUserMock,
  };
});

vi.mock("bcryptjs", () => ({
  default: {
    hash: hashMock,
    compare: vi.fn(),
  },
}));

vi.mock("nanoid", () => ({
  nanoid: () => "fixed-admin-id",
}));

vi.mock("./_core/sdk", () => ({
  sdk: {
    createSessionToken: createSessionTokenMock,
  },
}));

type CookieCall = {
  name: string;
  value: string;
  options: Record<string, unknown>;
};

function createPublicContext(): { ctx: TrpcContext; cookies: CookieCall[] } {
  const cookies: CookieCall[] = [];

  const ctx: TrpcContext = {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      cookie: (name: string, value: string, options: Record<string, unknown>) => {
        cookies.push({ name, value, options });
      },
    } as TrpcContext["res"],
  };

  return { ctx, cookies };
}

describe("auth.register", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUserByEmailMock.mockResolvedValue(null);
    hashMock.mockResolvedValue("hashed-password");
    createSessionTokenMock.mockResolvedValue("session-token");
    upsertUserMock.mockResolvedValue({
      _id: "user-id",
      openId: "loc_fixed-admin-id",
      name: "Admin User",
      email: "admin@example.com",
      role: "admin",
    });
  });

  it("creates admin users with the admin role and sets a session cookie", async () => {
    const { ctx, cookies } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.register({
      name: "Admin User",
      email: "admin@example.com",
      password: "secret123",
    });

    expect(result).toEqual({ success: true });
    expect(upsertUserMock).toHaveBeenCalledWith({
      openId: "loc_fixed-admin-id",
      name: "Admin User",
      email: "admin@example.com",
      loginMethod: "email",
      hashedPassword: "hashed-password",
      role: "admin",
    });
    expect(createSessionTokenMock).toHaveBeenCalledWith("loc_fixed-admin-id", {
      name: "Admin User",
      expiresInMs: ONE_YEAR_MS,
    });
    expect(cookies).toHaveLength(1);
    expect(cookies[0]).toMatchObject({
      name: COOKIE_NAME,
      value: "session-token",
      options: {
        httpOnly: true,
        maxAge: ONE_YEAR_MS,
        path: "/",
        sameSite: "lax",
        secure: true,
      },
    });
  });
});
