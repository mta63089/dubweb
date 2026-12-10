export type Profile={framework:string;language:string;styling:string;database:string;auth:string;hosting:string;cms:string;manager:string;brief:string;repairLimit:number;tokenLimit:number;review:boolean};
export const defaultProfile:Profile={framework:'Next.js (App Router)',language:'TypeScript',styling:'Tailwind CSS v4 + shadcn/ui',database:'None',auth:'None',hosting:'Cloudflare Workers',cms:'None',manager:'pnpm',brief:'',repairLimit:2,tokenLimit:100000,review:true};
export type Check={name:string;passed:boolean;code:number;output:string};
export type Task={id:string;title:string;description:string;status:string;createdAt:string;attempts:number;checks:Check[];report:string;feedback:string;checkpoint:string;tokens:number};
export type Article={id:string;title:string;slug:string;body:string;status:'draft'|'published';updatedAt:string};
export type Project={id:string;name:string;root:string;profile:Profile;tasks:Task[];articles:Article[];logs:{at:string;kind:string;message:string}[];tokens:number;previewURL:string;capture?:string};
export type State={projects:Project[];selected:string|null;busy:{projectId:string;phase:string;stopping:boolean}|null;dev:{projectId:string}|null};
export type Inspection={name:string;scripts:string[];git:string;files:string[];packageManager:string};
export type Capture={file:string;data:string};
export type StackChoice={title:string;reason:string;profile:Profile};
export type Discovery={root:string;name:string;profile:Profile;question:string;summary:string;managerUncertain:boolean;evidence:{name:string;dependencies:string[];scripts:string[];files:string[];packageManager:string|null;framework:string}};
export type GuideMessage={role:'user'|'assistant';text:string};
export type GuideRequest={kind:'names'|'stacks'|'import'|'chat';brief?:string;name?:string;root?:string;projectId?:string;section?:string;messages?:GuideMessage[]};
export type GuideReply={source?:'ai'|'local';names?:string[];stacks?:StackChoice[];summary?:string;question?:string;brief?:string;answer?:string};
export interface DubAPI{state():Promise<State>;subscribe(callback:(s:State)=>void):()=>void;choose():Promise<string>;discover(root:string):Promise<Discovery>;guide(input:GuideRequest):Promise<GuideReply>;guideStop(kind:GuideRequest['kind']):Promise<void>;add(input:{root:string;name:string;mode:'new'|'import';profile:Profile}):Promise<string>;select(id:string):Promise<void>;profile(p:Profile):Promise<void>;task(title:string,description:string):Promise<void>;decision(id:string,action:string,feedback?:string):Promise<void>;run(one:boolean):Promise<void>;stop():Promise<void>;inspect():Promise<Inspection>;install():Promise<void>;checks():Promise<void>;dev(script:string,url:string):Promise<void>;stopDev():Promise<void>;preview(url:string,width:number,height:number):Promise<void>;capture():Promise<Capture>;captureRead():Promise<Capture|null>;article(a:Partial<Article>):Promise<string>;deleteArticle(id:string):Promise<void>;export():Promise<string>;openFolder():Promise<void>}
declare global {interface Window{dub?:DubAPI}}
