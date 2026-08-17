import { v2 as cloudinary } from "cloudinary";

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function config() {
  let cloudName=(process.env.CLOUDINARY_CLOUD_NAME||"").trim().replace(/^["']|["']$/g,"");
  let apiKey=(process.env.CLOUDINARY_API_KEY||"").trim().replace(/^["']|["']$/g,"");
  let apiSecret=(process.env.CLOUDINARY_API_SECRET||"").trim().replace(/^["']|["']$/g,"");
  if((!cloudName||!apiKey||!apiSecret)&&process.env.CLOUDINARY_URL){try{const u=new URL(process.env.CLOUDINARY_URL.trim());if(u.protocol==="cloudinary:"){apiKey||=decodeURIComponent(u.username);apiSecret||=decodeURIComponent(u.password);cloudName||=u.hostname}}catch{}}
  if(!cloudName||!apiKey||!apiSecret)throw new Error("Cloudinary is not configured on the server.");
  cloudinary.config({cloud_name:cloudName,api_key:apiKey,api_secret:apiSecret,secure:true});
}

export function validateImageFile(file: File) {
  if(!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase() as typeof ALLOWED_IMAGE_TYPES[number]))throw new Error("Only JPEG, PNG, and WebP images are allowed.");
  if(file.size>MAX_IMAGE_BYTES)throw new Error("Image must be 8 MB or smaller.");
  if(file.size===0)throw new Error("Image file is empty.");
}

export async function uploadImageToCloudinary(file:File,folder:string){
  validateImageFile(file);config();
  const buffer=Buffer.from(await file.arrayBuffer());
  return new Promise<{secureUrl:string;publicId:string;width:number;height:number;format:string}>((resolve,reject)=>{
    const stream=cloudinary.uploader.upload_stream({folder,resource_type:"image",use_filename:true,unique_filename:true,overwrite:false},(error,result)=>error||!result?reject(error||new Error("Cloudinary upload failed.")):resolve({secureUrl:result.secure_url,publicId:result.public_id,width:result.width,height:result.height,format:result.format}));
    stream.end(buffer);
  });
}
