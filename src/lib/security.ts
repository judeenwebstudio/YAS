import { createHash, createHmac, timingSafeEqual, randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
export const hashPassword = (value: string) => bcrypt.hash(value, 12);
export const verifyPassword = (value: string, hash: string) => bcrypt.compare(value, hash);
export const randomToken = () => randomBytes(32).toString("hex");
export const tokenHash = (v: string) => createHash("sha256").update(v).digest("hex");
export function safeEqual(a: string, b: string) { const aa=Buffer.from(a); const bb=Buffer.from(b); return aa.length===bb.length && timingSafeEqual(aa,bb); }
export function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string, secret: string) { return safeEqual(createHmac("sha256",secret).update(`${orderId}|${paymentId}`).digest("hex"),signature); }
export function verifyWebhookSignature(body: string, signature: string, secret: string) { return safeEqual(createHmac("sha256",secret).update(body).digest("hex"),signature); }
const jwtKey = () => new TextEncoder().encode(process.env.AUTH_SECRET || "development-only-secret-change-me");
export async function signSession(payload: { sub: string; role: string; kind: "admin"|"customer"; sessionVersion?: number }) { return new SignJWT(payload).setProtectedHeader({alg:"HS256"}).setIssuedAt().setExpirationTime("7d").sign(jwtKey()); }
export async function verifySession(token: string) { return (await jwtVerify(token,jwtKey())).payload; }
export function sanitizeText(value: string, max=1000) { return value.replace(/[<>]/g, "").trim().slice(0,max); }
const hits = new Map<string,{count:number;reset:number}>();
export function rateLimit(key:string, limit=20, windowMs=60_000) { const now=Date.now(); const old=hits.get(key); if(!old||old.reset<now){hits.set(key,{count:1,reset:now+windowMs});return true;} if(old.count>=limit)return false; old.count++; return true; }
