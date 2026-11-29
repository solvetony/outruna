import { l, u, a as u$1, S, aM as u$2 } from './index-bFDc2j5Y.js';
import { n as n$1 } from './ScreenLayout-XFsWudNK-b5ibXESj.js';
import { L as Lock } from './lock-BzkMcTnE.js';
import './ModalFooter-BldNwiHO-CFvlP0hF.js';
import './Screen-Dtn4lspb-zTlBS9rH.js';
import './index-CWARkn2w-BwW3ZxhN.js';
import './createLucideIcon-kbbSCuog.js';

const n=({onClose:s,onProceed:i})=>/*#__PURE__*/u$1(n$1,{title:"Secure Your Account",subtitle:/*#__PURE__*/u$1(S,{children:["Please set a password to secure your account.",/*#__PURE__*/u$1("br",{}),"Losing access to this password and this device will make your account inaccessible."]}),icon:Lock,primaryCta:{label:"Add password",onClick:i},onClose:s,watermark:true}),m={component:()=>{let{closePrivyModal:e}=l(),{data:r,navigate:t,onUserCloseViaDialogOrKeybindRef:c}=u(),{onFailure:m}=r.setWalletPassword,l$1=()=>{m(new u$2("Exited before password was added to wallet")),e({shouldCallAuthOnSuccess:false});};return c.current=l$1,/*#__PURE__*/u$1(n,{onClose:l$1,onProceed:()=>{t("EmbeddedWalletPasswordUpdateScreen");}})}};

export { m as EmbeddedWalletPasswordUpdateSplashScreen, n as EmbeddedWalletPasswordUpdateSplashView, m as default };
