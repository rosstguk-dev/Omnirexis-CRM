"use server";

import { redirect } from "next/navigation";
import {
  createSession,
  createVercelPreviewDemoSession,
  destroySession,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ensureVercelPreviewDemoAccount } from "@/lib/vercel-preview-demo";

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Invalid email or password." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await createSession(user.id);
  redirect("/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function demoLoginAction() {
  try {
    const result = await ensureVercelPreviewDemoAccount(prisma);
    if (result.status === "unavailable") {
      return { error: "Demo mode is unavailable in this environment." };
    }
    if (!(await createVercelPreviewDemoSession())) {
      await createSession(result.userId);
    }
  } catch {
    return { error: "Demo mode is temporarily unavailable." };
  }
  redirect("/");
}

export async function registerAction(formData: FormData) {
  const { allowRegistration } = await import("@/lib/config");
  if (!allowRegistration()) {
    return {
      error:
        "Public registration is disabled on this preview. Use the demo login instead.",
    };
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const companyName = String(formData.get("companyName") ?? "").trim();

  if (!name || !email || !password || !companyName) {
    return { error: "All fields are required." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "An account with this email already exists." };

  const org = await prisma.organization.create({
    data: {
      name: companyName,
      demoMode: false,
      onboarding: JSON.stringify({ step: 2, completed: false }),
    },
  });

  const pipeline = await prisma.pipeline.create({
    data: {
      organizationId: org.id,
      name: "Sales Pipeline",
      isDefault: true,
      stages: {
        create: [
          { name: "Qualification", key: "qualification", position: 0, probability: 10, color: "#38BDF8" },
          { name: "Discovery", key: "discovery", position: 1, probability: 25, color: "#818CF8" },
          { name: "Proposal", key: "proposal", position: 2, probability: 50, color: "#A78BFA" },
          { name: "Negotiation", key: "negotiation", position: 3, probability: 75, color: "#FBBF24" },
          { name: "Won", key: "won", position: 4, probability: 100, color: "#10B981", isWon: true },
          { name: "Lost", key: "lost", position: 5, probability: 0, color: "#F43F5E", isLost: true },
        ],
      },
    },
  });

  void pipeline;

  const user = await prisma.user.create({
    data: {
      organizationId: org.id,
      email,
      name,
      role: "owner",
      passwordHash: await hashPassword(password),
    },
  });

  await createSession(user.id);
  redirect("/onboarding");
}
