export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cacheResponse } from "@/lib/cache";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const cacheKey = `auth:security:${session.user.id}`;
    const result = await cacheResponse(cacheKey, async () => {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { passwordHash: true, twoFactorEnabled: true }
      });

      if (!user) throw new Error('NOT_FOUND');

      return {
        hasPassword: !!user.passwordHash,
        twoFactorEnabled: user.twoFactorEnabled
      };
    }, 60); // Short TTL (60s) for security configuration cache

    return NextResponse.json(result, { status: 200 });

  } catch (error: any) {
    if (error.message === 'NOT_FOUND') {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    console.error("Security info error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
