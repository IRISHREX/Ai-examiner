import { Response } from "express";
import { AuthedRequest } from "../middleware/auth";
import { signup, login, SignupSchema, LoginSchema } from "../services/auth.service";
import { AiAccessGrant } from "../models";
import { ApiError } from "../utils/apiError";

export async function postSignup(req: AuthedRequest, res: Response) {
  const parsed = SignupSchema.safeParse(req.body);
  if (!parsed.success) throw new ApiError(400, "Invalid input", parsed.error.flatten().fieldErrors);
  const { user, token } = await signup(parsed.data);
  res.status(201).json({ user, token });
}

export async function postLogin(req: AuthedRequest, res: Response) {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) throw new ApiError(400, "Invalid input");
  const { user, token } = await login(parsed.data);
  res.json({ user, token });
}

export async function getMe(req: AuthedRequest, res: Response) {
  const grant = await AiAccessGrant.exists({ userId: req.user!.id });
  res.json({ user: req.user, hasAiAccess: Boolean(grant) });
}
