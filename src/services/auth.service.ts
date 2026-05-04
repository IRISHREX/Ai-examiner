import bcrypt from "bcryptjs";
import { z } from "zod";
import { User, AppRole } from "../models/User";
import { env } from "../config/env";
import { ApiError } from "../utils/apiError";
import { signToken } from "../middleware/auth";

export const SignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  displayName: z.string().min(1).max(100).optional(),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function signup(input: z.infer<typeof SignupSchema>) {
  const email = input.email.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, "Email already registered");

  const passwordHash = await bcrypt.hash(input.password, 10);

  // Role assignment mirrors the old handle_new_user() trigger:
  //   super-admin email → ['super_admin', 'admin']
  //   first user ever   → ['admin']
  //   everyone else     → ['taker']
  let roles: AppRole[];
  if (email === env.SUPER_ADMIN_EMAIL.toLowerCase()) {
    roles = ["super_admin", "admin"];
  } else {
    const adminExists = await User.exists({ roles: "admin" });
    roles = adminExists ? ["taker"] : ["admin"];
  }

  const user = await User.create({
    email,
    passwordHash,
    displayName: input.displayName ?? email.split("@")[0],
    roles,
  });

  const token = signToken({ id: String(user._id), email: user.email, roles: user.roles });
  return { user, token };
}

export async function login(input: z.infer<typeof LoginSchema>) {
  const user = await User.findOne({ email: input.email.toLowerCase() });
  if (!user) throw new ApiError(401, "Invalid credentials");
  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) throw new ApiError(401, "Invalid credentials");
  const token = signToken({ id: String(user._id), email: user.email, roles: user.roles });
  return { user, token };
}
