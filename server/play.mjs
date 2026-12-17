// Node 22. Run behind the game's HTTPS origin using a Play-authorized service account.
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
const products=new Set(['pathle_navigator','pathle_rewind','pathle_studio','pathle_pairs']);

export async function verify(token,packageName,request,product='pathle_navigator'){
  if(!products.has(product))throw new TypeError('Unknown product');
  if(typeof token!=='string'||!/^[a-zA-Z0-9._~-]{10,2048}$/.test(token)||/^\.+$/.test(token)){
    throw new TypeError('Invalid token');
  }
  const url='https://androidpublisher.googleapis.com/androidpublisher/v3/applications/'+
    encodeURIComponent(packageName)+'/purchases/products/'+product+'/tokens/'+encodeURIComponent(token);
  const receipt=await request(url,'GET');
  if(receipt.purchaseState!==0 || (receipt.productId && receipt.productId!==product)
     || receipt.consumptionState!==0)return {product,owned:false};
  if(receipt.acknowledgementState===0)await request(url+':acknowledge','POST');
  else if(receipt.acknowledgementState!==1)throw Error('Missing acknowledgment state');
  return {product,owned:true};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {GoogleAuth}=await import('google-auth-library');
  const packageName=process.env.PLAY_PACKAGE;
  if(!packageName)throw Error('Set PLAY_PACKAGE');
  const auth=new GoogleAuth({scopes:['https://www.googleapis.com/auth/androidpublisher']});
  const client=await auth.getClient();
  async function request(url,method){
    const response=await client.request({url,method,timeout:6000,data:method==='POST'?{}:undefined});
    return response.data;
  }
  createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Type','application/json');
    if(req.url!=='/api/play/verify'||req.method!=='POST'||
       req.headers['content-type']!=='application/json'){
      res.writeHead(404).end('{}');return;
    }
    let product;
    try{
      let body='';
      for await(const part of req){
        body+=part;
        if(body.length>4096){res.writeHead(413).end('{}');return}
      }
      const payload=JSON.parse(body);
      product=payload.product;
      const token=payload.token;
      if(!products.has(product))throw new TypeError("Unknown product");
      const result=await verify(token,packageName,request,product);
      res.end(JSON.stringify(result));
    }catch(error){
      const code=error.response?.status;
      if(code===404||code===410)res.end(JSON.stringify({product,owned:false}));
      else res.writeHead(error instanceof SyntaxError||error instanceof TypeError?400:503).end('{}');
    }
  }).listen(Number(process.env.PORT||8080));
}
