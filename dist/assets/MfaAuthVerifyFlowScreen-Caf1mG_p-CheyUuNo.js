import { N as Be, W as We, T, u, d as d$1, y, A, a as u$1 } from './index-CIuPQOOp.js';
import { R, U, K, X } from './to-ui-error-DriSyvzX-CPNbR0kk.js';
import './PinInput-DbZ0b1i1-CGpUk_3j.js';
import './FingerPrintIcon-CqfoTRln.js';
import './PhoneIcon-C-b9Cl_z.js';
import './ShieldCheckIcon-AEnhtsnr.js';
import './ModalFooter-BldNwiHO-BzMCw2tc.js';
import './ScreenLayout-XFsWudNK-BDIq9gUW.js';
import './Screen-Dtn4lspb-DWI3eoNp.js';
import './index-CWARkn2w-BZ1Vh3ev.js';
import './ExclamationTriangleIcon-B0jNxYVg.js';
import './StackedContainer-B2vaEl56-CwxD6g-5.js';
import './useGetTokenPrice-Ufl46eND-DuGnLs24.js';
import './useGetSolPrice-x7gfUIHJ-U9EyR3w4.js';
import './TransactionDetails-BOeB1w20-C-BxWknj.js';
import './WalletLink-wyEl6U-t-BWXw7d_E.js';
import './ethers-DNxEwCFm-XKOYrLIf.js';
import './getFormattedUsdFromLamports-De3U9GlO-DEGCue3X.js';
import './transaction-BNTP-bFm-pzOkNms_.js';
import './Layouts-BMRfo5hw-Dss6FIBX.js';
import './ChevronDownIcon-KK42R0__.js';

const d={component:()=>{let{user:d}=Be(),u$2=We(),h=T((()=>d?.mfaMethods.filter((o=>"passkey"!==o||!u$2.globalDisablePasskeys))??[]),[d?.mfaMethods,u$2.globalDisablePasskeys]),{data:j}=u(),[f,y$1]=d$1(h[0]),[v,k]=d$1(false),[g,w]=d$1(),[b,C]=d$1();if(y((()=>{y$1(h[0]);}),[h]),!j?.mfaVerify)throw Error("Missing modal data for MFA verification screen.");let{onFailure:M,onSuccess:S,generateOptions:I,verifyTotpCode:P,verifyPasskey:x,verifySmsCode:A$1,sendSmsCode:E}=j.mfaVerify,F=async o=>{if("passkey"!==o)try{y$1(o),"sms"===o&&(y$1(o),await E()),"totp"===o&&y$1(o);}catch(o){console.error(o);}else try{y$1(o);let t=await I();if(!t)throw Error("something went wrong");w(t),await x(t),k(!0),C(void 0),S();}catch(o){C(X(o));}},V=async o=>{C(void 0);try{if(!o||!f)return;if("passkey"===f){if(!g)throw Error("Missing passkey challenge");await x(g);}else "sms"===f?await A$1(o):"totp"===f&&await P(o);C(void 0),k(!0),S();}catch(o){throw X(o).error}},B=()=>{b||!v?M(b?.error??Error("Canceled MFA verification.")):S();},L=A(false);return y((()=>{!L.current&&f&&(L.current=true,F(f).finally((()=>{L.current=false;})));}),[open]),d?"passkey"===f?/*#__PURE__*/u$1(R,{account:d.linkedAccounts.filter((o=>"passkey"===o.type&&o.enrolledInMfa)).sort(((o,t)=>t.firstVerifiedAt.valueOf()-o.firstVerifiedAt.valueOf()))[0],submitSuccess:v,hasBlockingError:b?.isBlocking??false,error:b?.error,onClose:B,onBack:()=>{y$1(void 0),C(void 0);},handleSubmit:()=>V(g).catch(C)}):"sms"===f||"totp"===f?/*#__PURE__*/u$1(U,{selectedMethod:f,submitSuccess:v,hasBlockingError:b?.isBlocking??false,handleSubmitCode:V,onClose:B,onBack:h.length>1?()=>y$1(void 0):void 0}):/*#__PURE__*/u$1(K,{mfaMethods:h,onSelect:F,handleClose:B}):null}};

export { d as MfaAuthVerifyFlowScreen, d as default };
