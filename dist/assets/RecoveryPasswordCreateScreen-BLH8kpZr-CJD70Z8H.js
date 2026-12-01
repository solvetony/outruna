import { u as u$1, W as We, d, aK as pn, N as Be, l, y, a as u$2, a7 as ri, aM as u$3 } from './index-BCUExil_.js';
import { o as oe, p as pe } from './SetWalletPasswordForm-mtF9E932-DAfoIHVW.js';
import './ExclamationTriangleIcon-BYyzvDNz.js';
import './Layouts-BMRfo5hw-C8Zlk0p0.js';
import './ModalFooter-BldNwiHO-DADovvBn.js';
import './shared-C4KM7VSO-D72xV9qx.js';
import './Checkbox-D1EDeo41-mcOoMiG6.js';
import './CheckCircleIcon-DCY0VFlj.js';
import './ScreenHeader-CHmc4-Lu-DXNCsrHy.js';

const u={component:()=>{let{navigate:u,data:d$1,onUserCloseViaDialogOrKeybindRef:h}=u$1(),w=We(),[y$1,j]=d(""),[v,f]=d(false),[g,C]=d(),[I,x]=d(null),{create:b}=pn(),{authenticated:S,user:P}=Be(),{closePrivyModal:k,isNewUserThisSession:A,initializeWalletProxy:M}=l(),{onSuccess:T,onFailure:U,callAuthOnSuccessOnClose:E,shouldCreateEth:O,shouldCreateSol:W}=d$1.createWallet,[D,L]=d(null),F=new ri((async()=>{try{let e;if(O&&W)e=await b({recoveryMethod:"user-passcode",recoveryPassword:g,chainType:"ethereum",walletIndex:0,latestUser:P}),e=await b({chainType:"solana",walletIndex:0,latestUser:e.user});else if(W)e=await b({recoveryMethod:"user-passcode",recoveryPassword:g,chainType:"solana",walletIndex:0,latestUser:P});else {if(!O)throw Error("Invalid args to create wallet");e=await b({recoveryMethod:"user-passcode",recoveryPassword:g,chainType:"ethereum",walletIndex:0,latestUser:P});}L(e),A?u("EmbeddedWalletCreatedScreen"):(T(e),k({shouldCallAuthOnSuccess:E}));}catch(e){j(e.message);}}));y((()=>{I||M(3e4).then((e=>x(e)));}),[I]),y((()=>{if(!S||!P)return u("LandingScreen"),void U(Error("User must be authenticated before creating a Privy wallet"))}),[S]),h.current=()=>null;return u$2(pe,{config:{initiatedBy:"automatic"},appName:w?.name||"privy",loading:!I,buttonLoading:v,buttonHideAnimations:!D&&v,isResettingPassword:false,error:y$1,password:g||"",onClose:()=>{D&&"user-passcode"!==D.account.recoveryMethod?(U(new u$3("User created a wallet but failed to set a password for it")),k({shouldCallAuthOnSuccess:false})):D?(T(D),k({shouldCallAuthOnSuccess:E})):(U(new u$3("User wallet creation failed")),k({shouldCallAuthOnSuccess:false}));},onPasswordChange:C,onPasswordGenerate:()=>C(oe()),onSubmit:async()=>(f(true),F.execute().then((()=>new Promise((e=>setTimeout(e,250))))).finally((()=>f(false))))})}};

export { u as EmbeddedWalletPasswordCreateScreen, u as default };
