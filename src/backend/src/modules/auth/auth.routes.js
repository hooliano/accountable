import { Router } from "express";
import {
  register,
  login,
  logout,
  me,
  updateProfile,
  publicProfile,
} from "./auth.controller.js";
import { requireAuth } from "../../middleware/auth.js";

const router = Router();
router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);

router.patch("/profile", requireAuth, updateProfile);
router.get("/profiles/:username", publicProfile);

export default router;
