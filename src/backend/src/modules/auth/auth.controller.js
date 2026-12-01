import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../../lib/prisma.js";
import { containsBlockedLanguage } from "../moderation/moderation.service.js";

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SAFE_USER = {
  id: true,
  username: true,
  email: true,
  role: true,
  createdAt: true,
  displayName: true,
  avatarUrl: true,
  bio: true,
  location: true,
  website: true,
};

function setAuthCookie(res, user) {
  const token = jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
  );
  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export async function register(req, res) {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: "All fields are required." });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: "Invalid email address." });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ error: "Password must be at least 8 characters." });
    }

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: email.toLowerCase() }, { username }] },
    });
    if (existing) {
      return res
        .status(409)
        .json({ error: "Username or email already in use." });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await prisma.user.create({
      data: { username, email: email.toLowerCase(), passwordHash },
      select: SAFE_USER,
    });

    setAuthCookie(res, user); // log them in right after registering
    return res.status(201).json({ user });
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ error: "Something went wrong." });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Email and password are required." });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    const valid = user && (await bcrypt.compare(password, user.passwordHash));

    // Same message either way, so attackers can't learn which emails exist
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    setAuthCookie(res, user);
    const { passwordHash, ...safeUser } = user;
    return res.json({ user: safeUser });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Something went wrong." });
  }
}

export function logout(req, res) {
  res.clearCookie("token", { httpOnly: true, sameSite: "lax" });
  return res.json({ message: "Logged out." });
}

export async function me(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: SAFE_USER,
  });
  if (!user) return res.status(404).json({ error: "User not found." });
  return res.json({ user });
}

export async function updateProfile(req, res) {
  const {
    displayName,
    avatarUrl,
    bio = "",
    location = "",
    website = "",
  } = req.body ?? {};

  if (typeof displayName !== "string" || typeof avatarUrl !== "string") {
    return res.status(400).json({
      error: "Display name and image URL must be text.",
    });
  }

  if (
    typeof bio !== "string" ||
    bio.length > 500 ||
    typeof location !== "string" ||
    location.length > 100 ||
    typeof website !== "string" ||
    website.length > 2048
  ) {
    return res
      .status(400)
      .json({ error: "Check your bio, location, and website lengths." });
  }
  if (website.trim()) {
    try {
      const url = new URL(website.trim());
      if (
        !["https:", "http:"].includes(url.protocol) ||
        url.username ||
        url.password
      )
        throw new Error();
    } catch {
      return res
        .status(400)
        .json({ error: "Enter a valid HTTP or HTTPS website URL." });
    }
  }
  const name = displayName.trim();
  const image = avatarUrl.trim();

  if (name.length > 60 || image.length > 2048) {
    return res.status(400).json({
      error: "Display name or image URL is too long.",
    });
  }

  if (image) {
    try {
      const url = new URL(image);

      if (url.protocol !== "https:" || url.username || url.password) {
        throw new Error("Invalid image URL");
      }
    } catch {
      return res.status(400).json({
        error: "Enter a valid HTTPS image URL.",
      });
    }
  }

    if ([name, bio, location].some(containsBlockedLanguage)) {
    return res.status(400).json({
      error: "Remove blocked language from your display name, bio, or location.",
    });
  }

  try {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        displayName: name || null,
        avatarUrl: image || null,
        bio: bio.trim() || null,
        location: location.trim() || null,
        website: website.trim() || null,
      },
      select: SAFE_USER,
    });

    return res.json({ user });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "User not found." });
    }

    console.error("Profile update error:", err);
    return res.status(500).json({
      error: "Could not update profile.",
    });
  }
}
export async function publicProfile(req, res) {
  const user = await prisma.user.findUnique({
    where: { username: req.params.username },
    select: {
      username: true,
      displayName: true,
      avatarUrl: true,
      bio: true,
      location: true,
      website: true,
      createdAt: true,
    },
  });
  if (!user) return res.status(404).json({ error: "Profile not found." });
  res.json({ user });
}
