import { N as Be, W as We, T, d, bt as Vn, y, A, a as u$1 } from './index-ClQ_Cg2G.js';
import { R, U, K, X } from './to-ui-error-DriSyvzX-D-tLuLzp.js';
import './PinInput-DbZ0b1i1-0hw_MbFW.js';
import './FingerPrintIcon-K9r-_uD_.js';
import './PhoneIcon-1nzOzSqF.js';
import './ShieldCheckIcon-Rff_jpsf.js';
import './ModalFooter-BldNwiHO-tSvdii2z.js';
import './ScreenLayout-XFsWudNK-DAbjAC36.js';
import './Screen-Dtn4lspb-DwH0wk_Y.js';
import './index-CWARkn2w-wXsnFLlP.js';
import './ExclamationTriangleIcon-BEcaewi8.js';
import './StackedContainer-B2vaEl56-BtmGliav.js';
import './useGetTokenPrice-Ufl46eND-C5dxz0xw.js';
import './useGetSolPrice-x7gfUIHJ-BTmCHhRH.js';
import './TransactionDetails-BOeB1w20-DagGCC56.js';
import './WalletLink-wyEl6U-t-C_nxvu11.js';
import './ethers-DNxEwCFm-DbUFacAr.js';
import './getFormattedUsdFromLamports-De3U9GlO-DEGCue3X.js';
import './transaction-BNTP-bFm-pzOkNms_.js';
import './Layouts-BMRfo5hw-JkNO42TT.js';
import './ChevronDownIcon-BGOsJOoP.js';

const u=({onClose:u})=>{let{user:d$1}=Be(),j=We(),h=T((()=>d$1?.mfaMethods.filter((o=>"passkey"!==o||!j.globalDisablePasskeys))??[]),[d$1?.mfaMethods,j.globalDisablePasskeys]),[f,y$1]=d(h[0]??null),{init:v,cancel:k,submit:g}=Vn(),[b,w]=d(false),[C,I]=d(null),[x,P]=d();y((()=>{y$1(h[0]??null);}),[h]);let S=A(false);async function M(o){P(void 0);try{if(!o||!f)return;await g(f,o),w(!0),P(void 0),u();}catch(o){throw X(o).error}}async function A$1(o){if("passkey"!==o)try{y$1(o),await v(o);}catch(o){console.error(o);}else try{y$1(o);let t=await v(o);if(!t)throw Error("something went wrong");I(t),await g(o,t),w(!0),P(void 0),u();}catch(o){P(X(o));}}y((()=>{!S.current&&f&&(S.current=true,A$1(f).finally((()=>{S.current=false;})));}),[]);let B=()=>{y$1(null),P(void 0),k(),u();};return d$1?"passkey"===f?/*#__PURE__*/u$1(R,{account:d$1.linkedAccounts.filter((o=>"passkey"===o.type&&o.enrolledInMfa)).sort(((o,t)=>t.firstVerifiedAt.valueOf()-o.firstVerifiedAt.valueOf()))[0],submitSuccess:b,hasBlockingError:x?.isBlocking??false,error:x?.error,onClose:B,onBack:()=>{y$1(null),P(void 0);},handleSubmit:()=>M(C).catch(P)}):f?/*#__PURE__*/u$1(U,{submitSuccess:b,hasBlockingError:x?.isBlocking??false,handleSubmitCode:M,selectedMethod:f,onClose:B,onBack:h.length>1?()=>y$1(null):void 0}):/*#__PURE__*/u$1(K,{mfaMethods:h,onSelect:A$1,handleClose:B}):null};

export { u as MfaVerifyFlowScreen, u as default };
