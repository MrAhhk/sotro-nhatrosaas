import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";

export interface AuthUser {
  userId: string;
  email: string;
  fullName: string;
  role: "admin" | "landlord" | "tenant";
}

function getSecret() {
  const secret = process.env.JWT_SECRET || "dev-only-nhatrosaas-jwt-secret-key-change-me";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signToken(user: AuthUser): Promise<string> {
  return new SignJWT({
    email: user.email,
    full_name: user.fullName,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function signResetToken(
  userId: string,
  email: string,
  hashFingerprint: string
): Promise<string> {
  return new SignJWT({
    email,
    purpose: "password_reset",
    ph: hashFingerprint,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(getSecret());
}

export async function verifyResetToken(
  token: string
): Promise<{ userId: string; email: string; ph: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (payload.purpose !== "password_reset" || !payload.sub || !payload.ph) return null;
    return {
      userId: String(payload.sub),
      email: String(payload.email || ""),
      ph: String(payload.ph),
    };
  } catch {
    return null;
  }
}

export async function getAuthUser(req: Request): Promise<AuthUser | null> {
  const header = req.headers.get("authorization") || req.headers.get("Authorization");
  if (!header) return null;
  const token = header.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.sub) return null;
    return {
      userId: String(payload.sub),
      email: String(payload.email || ""),
      fullName: String(payload.full_name || ""),
      role: (payload.role as AuthUser["role"]) || "tenant",
    };
  } catch {
    return null;
  }
}

export async function requireAuth(req: Request): Promise<AuthUser | Response> {
  const user = await getAuthUser(req);
  if (!user) {
    return Response.json(
      { error: "UNAUTHORIZED", message: "Vui lòng đăng nhập để tiếp tục" },
      { status: 401 }
    );
  }
  return user;
}

export async function requireLandlord(req: Request): Promise<AuthUser | Response> {
  const user = await requireAuth(req);
  if (user instanceof Response) return user;
  if (user.role !== "landlord" && user.role !== "admin") {
    return Response.json(
      { error: "FORBIDDEN", message: "Chức năng chỉ dành cho Chủ trọ hoặc Quản trị viên" },
      { status: 403 }
    );
  }
  return user;
}

export async function requireAdmin(req: Request): Promise<AuthUser | Response> {
  const user = await requireAuth(req);
  if (user instanceof Response) return user;
  if (user.role !== "admin") {
    return Response.json(
      { error: "FORBIDDEN", message: "Chức năng chỉ dành cho Quản trị viên" },
      { status: 403 }
    );
  }
  return user;
}
