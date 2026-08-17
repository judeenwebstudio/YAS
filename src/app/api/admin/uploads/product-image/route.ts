import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { hasAdminPermission } from "@/lib/admin-rbac";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";

export async function POST(request:Request){
  const admin=await getAdminSession().catch(()=>null);
  if(!admin)return NextResponse.json({error:"Unauthorized"},{status:401});
  if(!hasAdminPermission(admin.role,"products.manage"))return NextResponse.json({error:"Forbidden"},{status:403});
  try{const form=await request.formData(),file=form.get("file");if(!(file instanceof File))return NextResponse.json({error:"No file provided in request."},{status:400});const result=await uploadImageToCloudinary(file,"yas/products");return NextResponse.json({success:true,...result})}catch(error){const message=error instanceof Error?error.message:"Failed to upload product image";return NextResponse.json({error:message},{status:message.includes("8 MB")?413:400})}
}
