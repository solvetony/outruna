import { N as Be, W as We, T, d, bt as Vn, y, A, a as u$1 } from './index-DHh91Ja1.js';
import { R, U, K, X } from './to-ui-error-DriSyvzX-OxqkXN1j.js';
import './PinInput-DbZ0b1i1-Buh2t7qz.js';
import './FingerPrintIcon-CcrfCjL-.js';
import './PhoneIcon-oKXJOkpu.js';
import './ShieldCheckIcon-Vn6qzYIg.js';
import './ModalFooter-BldNwiHO-B0YGkMj-.js';
import './ScreenLayout-XFsWudNK-DJk3aRqp.js';
import './Screen-Dtn4lspb-DnUCdR4K.js';
import './index-CWARkn2w-D8Et647F.js';
import './ExclamationTriangleIcon-BHcVSqZ9.js';
import './StackedContainer-B2vaEl56-BUNak0Ot.js';
import './useGetTokenPrice-Ufl46eND-CCtn36MB.js';
import './useGetSolPrice-x7gfUIHJ-C8iYCRCO.js';
import './TransactionDetails-BOeB1w20-CHrt4x1L.js';
import './WalletLink-wyEl6U-t-BYbRUlWp.js';
import './ethers-DNxEwCFm-CTMo0V6A.js';
import './getFormattedUsdFromLamports-De3U9GlO-DEGCue3X.js';
import './transaction-BNTP-bFm-pzOkNms_.js';
import './Layouts-BMRfo5hw-D45rktT8.js';
import './ChevronDownIcon-CiSgeMmg.js';

const u=({onClose:u})=>{let{user:d$1}=Be(),j=We(),h=T((()=>d$1?.mfaMethods.filter((o=>"passkey"!==o||!j.globalDisablePasskeys))??[]),[d$1?.mfaMethods,j.globalDisablePasskeys]),[f,y$1]=d(h[0]??null),{init:v,cancel:k,submit:g}=Vn(),[b,w]=d(false),[C,I]=d(null),[x,P]=d();y((()=>{y$1(h[0]??null);}),[h]);let S=A(false);async function M(o){P(void 0);try{if(!o||!f)return;await g(f,o),w(!0),P(void 0),u();}catch(o){throw X(o).error}}async function A$1(o){if("passkey"!==o)try{y$1(o),await v(o);}catch(o){console.error(o);}else try{y$1(o);let t=await v(o);if(!t)throw Error("something went wrong");I(t),await g(o,t),w(!0),P(void 0),u();}catch(o){P(X(o));}}y((()=>{!S.current&&f&&(S.current=true,A$1(f).finally((()=>{S.current=false;})));}),[]);let B=()=>{y$1(null),P(void 0),k(),u();};return d$1?"passkey"===f?/*#__PURE__*/u$1(R,{account:d$1.linkedAccounts.filter((o=>"passkey"===o.type&&o.enrolledInMfa)).sort(((o,t)=>t.firstVerifiedAt.valueOf()-o.firstVerifiedAt.valueOf()))[0],submitSuccess:b,hasBlockingError:x?.isBlocking??false,error:x?.error,onClose:B,onBack:()=>{y$1(null),P(void 0);},handleSubmit:()=>M(C).catch(P)}):f?/*#__PURE__*/u$1(U,{submitSuccess:b,hasBlockingError:x?.isBlocking??false,handleSubmitCode:M,selectedMethod:f,onClose:B,onBack:h.length>1?()=>y$1(null):void 0}):/*#__PURE__*/u$1(K,{mfaMethods:h,onSelect:A$1,handleClose:B}):null};

export { u as MfaVerifyFlowScreen, u as default };
