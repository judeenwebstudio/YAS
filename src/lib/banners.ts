import { db } from "@/lib/db";

export function safeBannerUrl(value:unknown){const v=String(value||"").trim();if(!v)return null;if(v.startsWith("/")&&!v.startsWith("//"))return v;try{const u=new URL(v);if(u.protocol==="https:")return u.toString()}catch{}throw new Error("CTA URLs must be site-relative paths or HTTPS URLs.")}
export function optionalText(value:unknown,max=160){const v=String(value||"").trim();return v?v.slice(0,max):null}
export function parseDate(value:unknown){if(!value)return null;const d=new Date(String(value));if(Number.isNaN(d.getTime()))throw new Error("Invalid schedule date.");return d}

export function parseBannerInput(body:Record<string,unknown>){
  const name=optionalText(body.name,100),desktopMediaId=optionalText(body.desktopMediaId,100);
  if(!name||!desktopMediaId)throw new Error("Banner name and desktop image are required.");
  const startAt=parseDate(body.startAt),endAt=parseDate(body.endAt);if(startAt&&endAt&&endAt<=startAt)throw new Error("End date must be after start date.");
  return{name,placement:body.placement==="HOMEPAGE_PROMO"?"HOMEPAGE_PROMO" as const:"HOMEPAGE_HERO" as const,desktopMediaId,mobileMediaId:optionalText(body.mobileMediaId,100),eyebrow:optionalText(body.eyebrow,80),heading:optionalText(body.heading,120),subheading:optionalText(body.subheading,300),primaryButtonLabel:optionalText(body.primaryButtonLabel,40),primaryButtonUrl:safeBannerUrl(body.primaryButtonUrl),secondaryButtonLabel:optionalText(body.secondaryButtonLabel,40),secondaryButtonUrl:safeBannerUrl(body.secondaryButtonUrl),active:Boolean(body.active),startAt,endAt,sortOrder:Number.isFinite(Number(body.sortOrder))?Math.trunc(Number(body.sortOrder)):0};
}

export async function getActiveHomepageHero(){
  const now=new Date();
  try{return await db.banner.findFirst({where:{placement:"HOMEPAGE_HERO",active:true,AND:[{OR:[{startAt:null},{startAt:{lte:now}}]},{OR:[{endAt:null},{endAt:{gt:now}}]}],desktopMedia:{archived:false}},include:{desktopMedia:true,mobileMedia:true},orderBy:[{sortOrder:"asc"},{updatedAt:"desc"}]})}catch{return null}
}

export async function getActiveHomepageCategoryPromos(){
  const now=new Date();
  try{return await db.banner.findMany({where:{placement:"HOMEPAGE_PROMO",active:true,primaryButtonUrl:{in:["/men","/women","/unisex","/kids"]},AND:[{OR:[{startAt:null},{startAt:{lte:now}}]},{OR:[{endAt:null},{endAt:{gt:now}}]}],desktopMedia:{archived:false}},include:{desktopMedia:true},orderBy:[{sortOrder:"asc"},{updatedAt:"desc"}]})}catch{return []}
}

export async function getActiveHomepageCampaign(){
  const now=new Date();
  try{return await db.banner.findFirst({where:{placement:"HOMEPAGE_PROMO",active:true,OR:[{primaryButtonUrl:null},{primaryButtonUrl:{notIn:["/men","/women","/unisex","/kids"]}}],AND:[{OR:[{startAt:null},{startAt:{lte:now}}]},{OR:[{endAt:null},{endAt:{gt:now}}]}],desktopMedia:{archived:false}},include:{desktopMedia:true,mobileMedia:true},orderBy:[{sortOrder:"asc"},{updatedAt:"desc"}]})}catch{return null}
}
