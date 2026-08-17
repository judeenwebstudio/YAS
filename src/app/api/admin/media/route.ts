import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminPermission } from "@/lib/admin";
import { rateLimit } from "@/lib/security";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";

export async function POST(request: Request) {
  try {
    const admin=await requireAdminPermission("media.manage");
    if(!rateLimit(`media-upload:${admin.id}`,20,300000))return NextResponse.json({error:"Too many uploads."},{status:429});
    const form=await request.formData(),file=form.get("file"),title=String(form.get("title")||"").trim().slice(0,120),altText=String(form.get("altText")||"").trim().slice(0,240);
    if(!(file instanceof File)||!title||!altText)return NextResponse.json({error:"Image, title and meaningful alt text are required."},{status:400});
    const uploaded=await uploadImageToCloudinary(file,"yas/media");
    const asset=await db.$transaction(async tx=>{const row=await tx.mediaAsset.create({data:{title,altText,publicUrl:uploaded.secureUrl,providerPublicId:uploaded.publicId,width:uploaded.width,height:uploaded.height,mimeType:file.type,fileSize:file.size,createdByAdminId:admin.id}});await tx.auditLog.create({data:{adminId:admin.id,action:"MEDIA_UPLOADED",entity:"MediaAsset",entityId:row.id,metadata:{title,width:row.width,height:row.height,mimeType:row.mimeType}}});return row});
    return NextResponse.json(asset,{status:201});
  } catch(e) { return NextResponse.json({error:e instanceof Error?e.message:"Upload failed."},{status:400}); }
}
