const {seed, change, replay}=require("../server");
const accounts=["Karan","Vansh","Dhruv","Satyam","Desk","Donor"];
const response=(statusCode,value)=>({
  statusCode, headers:{"content-type":"application/json","cache-control":"no-store"},
  body:JSON.stringify(value)
});

// The only public entry point is a JWT-authorized HTTP API route.
function createHandler(store,clientId){
  return async event=>{
    const claims=event.requestContext?.authorizer?.jwt?.claims;
    const user=claims?.username;
    if(!clientId || claims?.client_id!==clientId || claims?.token_use!=="access" ||
       !accounts.includes(user)) return response(403,{error:"Unassigned account"});
    const method=event.requestContext.http.method;
    if(method==="GET" && event.rawPath==="/replay")return response(200,replay());
    if(event.rawPath!=="/api" || !["GET","POST"].includes(method))return response(404,{});
    let command;
    if(method==="POST"){
      try{
        if(event.isBase64Encoded || !event.body || event.body.length>2048)throw Error();
        command=JSON.parse(event.body);
        if(!command || typeof command!=="object" || Array.isArray(command))throw Error();
        command.user=user;
      }catch{return response(400,{error:"Invalid action"})}
    }
    try{
      const {board,version}=await store.read();
      const snapshot=(status=200)=>response(status,{...board,version,user});
      if(!command)return snapshot();
      if(command.version!==version)return snapshot(409);
      const next=structuredClone(board);
      if(!change(next,command))return snapshot(409);
      if(Buffer.byteLength(JSON.stringify(next))>340000)return response(507,{error:"Board full"});
      if(!await store.write(next,version)){
        const latest=await store.read();
        return response(409,{...latest.board,version:latest.version,user});
      }
      return response(200,{...next,version:version+1,user});
    }catch(e){
      console.error("Board error",e.name);
      return response(503,{error:"Board temporarily unavailable"});
    }
  };
}
function dynamo(){
  const {DynamoDBClient,GetItemCommand,PutItemCommand}=require("@aws-sdk/client-dynamodb");
  const db=new DynamoDBClient({});
  const TableName=process.env.TABLE, Key={id:{S:"bhopal"}};
  return {
    async read(){
      const {Item}=await db.send(new GetItemCommand({TableName,Key,ConsistentRead:true}));
      return Item?{board:JSON.parse(Item.board.S),version:Number(Item.rev.N)}:{board:seed(),version:0};
    },
    async write(board,version){
      try{
        await db.send(new PutItemCommand({TableName,
          Item:{...Key,board:{S:JSON.stringify(board)},rev:{N:String(version+1)}},
          ConditionExpression:version?"rev = :old":"attribute_not_exists(id)",
          ...(version?{ExpressionAttributeValues:{":old":{N:String(version)}}}:{})
        }));
        return true;
      }catch(e){if(e.name==="ConditionalCheckFailedException")return false;throw e}
    }
  };
}
let handler;
exports.handler=event=>(handler??=createHandler(dynamo(),process.env.CLIENT_ID))(event);
exports.createHandler=createHandler;
