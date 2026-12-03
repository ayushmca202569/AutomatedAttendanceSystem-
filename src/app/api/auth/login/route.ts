import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
export async function POST(req: Request) {
 try {
  const body=z.object({email:z.string().email(),password:z.string().min(1)}).parse(await req.json());
  const user=await prisma.user.findUnique({where:{email:body.email}});
  if(!user || !(await bcrypt.compare(body.password,user.passwordHash))) return NextResponse.json({error:"Invalid email or password"},{status:401});
  await createSession(user);
  return NextResponse.json({role:user.role,mustChangePassword:user.mustChangePassword});
 } catch { return NextResponse.json({error:"Invalid request"},{status:400}); }
}