import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
async function main() {
  const passwordHash = await bcrypt.hash("Password@123", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@attendwise.local" },
    update: {},
    create: { name: "System Admin", email: "admin@attendwise.local", passwordHash, role: Role.ADMIN }
  });
  const facultyUser = await prisma.user.upsert({
    where: { email: "faculty@attendwise.local" }, update: {},
    create: { name: "Demo Faculty", email: "faculty@attendwise.local", passwordHash, role: Role.FACULTY }
  });
  const faculty = await prisma.faculty.upsert({
    where: { employeeCode: "FAC001" }, update: {},
    create: { employeeCode: "FAC001", department: "Computer Science", userId: facultyUser.id }
  });
  const subject = await prisma.subject.upsert({
    where: { code: "CS301" }, update: {},
    create: { code: "CS301", name: "Database Management Systems", semester: 5, facultyId: faculty.id }
  });
  for (let i = 1; i <= 3; i++) {
    const email = `student${i}@attendwise.local`;
    const user = await prisma.user.upsert({ where: { email }, update: {},
      create: { name: `Demo Student ${i}`, email, passwordHash, role: Role.STUDENT, mustChangePassword: true } });
    await prisma.student.upsert({ where: { rollNo: `CS5${String(i).padStart(2,"0")}` }, update: {},
      create: { rollNo: `CS5${String(i).padStart(2,"0")}`, semester: 5, department: "Computer Science", userId: user.id } });
  }
  console.log("Seeded demo data. Admin:", admin.email, "Subject:", subject.code);
}
main().finally(() => prisma.$disconnect());