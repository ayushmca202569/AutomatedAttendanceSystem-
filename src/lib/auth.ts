
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";

const secretValue =
  process.env.JWT_SECRET ||
  "development-only-secret-change-this-32chars";

if (secretValue.length < 32) {
  throw new Error("JWT_SECRET must contain at least 32 characters.");
}

const secret = new TextEncoder().encode(secretValue);

const COOKIE_NAME = "attendwise_session";
const SESSION_DURATION = 60 * 60 * 24 * 7;

export async function createSession(user: {
  id: string;
  role: string;
}) {
  const token = await new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION,
  });
}

export async function getSession() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    if (!token) {
      return null;
    }

    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    if (!payload.sub) {
      return null;
    }

    const user = await prisma.user.findUnique({
      where: {
        id: payload.sub,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        mustChangePassword: true,
        student: {
          select: {
            id: true,
            rollNo: true,
            semester: true,
            department: true,
          },
        },
        faculty: {
          select: {
            id: true,
          },
        },
      },
    });

    return user;
  } catch (error) {
    console.error("Session verification error:", error);
    return null;
  }
}

export async function destroySession() {
  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function requireRole(roles: string[]) {
  const user = await getSession();

  if (!user || !roles.includes(user.role)) {
    throw new Error("FORBIDDEN");
  }

  return user;
}
