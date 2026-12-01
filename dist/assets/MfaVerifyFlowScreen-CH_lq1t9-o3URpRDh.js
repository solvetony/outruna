import { N as Be, W as We, T, d, bt as Vn, y, A, a as u$1 } from './index-CRiM25BG.js';
import { R, U, K, X } from './to-ui-error-DriSyvzX-BbaT4VPd.js';
import './PinInput-DbZ0b1i1-CtOi6aq-.js';
import './FingerPrintIcon-DXH64pFj.js';
import './PhoneIcon-CAPS724y.js';
import './ShieldCheckIcon-BOOBWmaR.js';
import './ModalFooter-BldNwiHO-DCzcXCXN.js';
import './ScreenLayout-XFsWudNK-D5I-0g8E.js';
import './Screen-Dtn4lspb-ijZ-jDdC.js';
import './index-CWARkn2w-CFJR9Ioq.js';
import './ExclamationTriangleIcon-DfCueuQg.js';
import './StackedContainer-B2vaEl56-rjafLWPF.js';
import './useGetTokenPrice-Ufl46eND-2N3nKMTl.js';
import './useGetSolPrice-x7gfUIHJ-CEArPurd.js';
import './TransactionDetails-BOeB1w20-DnM_LXCD.js';
import './WalletLink-wyEl6U-t-Cz-C31bC.js';
import './ethers-DNxEwCFm-Bbxp6e09.js';
import './getFormattedUsdFromLamports-De3U9GlO-DEGCue3X.js';
import './transaction-BNTP-bFm-pzOkNms_.js';
import './Layouts-BMRfo5hw-BL3gO493.js';
import './ChevronDownIcon-B0tkuHX5.js';

const u=({onClose:u})=>{let{user:d$1}=Be(),j=We(),h=T((()=>d$1?.mfaMethods.filter((o=>"passkey"!==o||!j.globalDisablePasskeys))??[]),[d$1?.mfaMethods,j.globalDisablePasskeys]),[f,y$1]=d(h[0]??null),{init:v,cancel:k,submit:g}=Vn(),[b,w]=d(false),[C,I]=d(null),[x,P]=d();y((()=>{y$1(h[0]??null);}),[h]);let S=A(false);async function M(o){P(void 0);try{if(!o||!f)return;await g(f,o),w(!0),P(void 0),u();}catch(o){throw X(o).error}}async function A$1(o){if("passkey"!==o)try{y$1(o),await v(o);}catch(o){console.error(o);}else try{y$1(o);let t=await v(o);if(!t)throw Error("something went wrong");I(t),await g(o,t),w(!0),P(void 0),u();}catch(o){P(X(o));}}y((()=>{!S.current&&f&&(S.current=true,A$1(f).finally((()=>{S.current=false;})));}),[]);let B=()=>{y$1(null),P(void 0),k(),u();};return d$1?"passkey"===f?/*#__PURE__*/u$1(R,{account:d$1.linkedAccounts.filter((o=>"passkey"===o.type&&o.enrolledInMfa)).sort(((o,t)=>t.firstVerifiedAt.valueOf()-o.firstVerifiedAt.valueOf()))[0],submitSuccess:b,hasBlockingError:x?.isBlocking??false,error:x?.error,onClose:B,onBack:()=>{y$1(null),P(void 0);},handleSubmit:()=>M(C).catch(P)}):f?/*#__PURE__*/u$1(U,{submitSuccess:b,hasBlockingError:x?.isBlocking??false,handleSubmitCode:M,selectedMethod:f,onClose:B,onBack:h.length>1?()=>y$1(null):void 0}):/*#__PURE__*/u$1(K,{mfaMethods:h,onSelect:A$1,handleClose:B}):null};

export { u as MfaVerifyFlowScreen, u as default };
