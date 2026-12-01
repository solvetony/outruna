import { a as u, d, N as Be, l, u as u$1, G as Gr, W as We, ax as r, ay as W, S } from './index-BJ8hzVx3.js';
import { F as ForwardRef } from './EnvelopeIcon-5lq0sHJj.js';
import { e } from './Layouts-BMRfo5hw-BPxhnkQM.js';
import { b } from './ModalFooter-BldNwiHO-Cg-Kewje.js';
import { t, i } from './EmailInputForm-Cqo1mda8-CUd6Oyvp.js';
import { e as e$1 } from './ErrorMessage-D8VaAP5m-B-vRNCzB.js';
import { n } from './ScreenLayout-XFsWudNK-CPcbE1Zo.js';
import { M as Mail } from './mail-BtMAZ61H.js';
import './Screen-Dtn4lspb-C2eRGwQb.js';
import './index-CWARkn2w-BbeY-ITv.js';
import './createLucideIcon-88RFifbv.js';

const g=()=>{let[o,i$1]=d(""),[f,g]=d(""),[w,k]=d(false),{authenticated:b$1,user:E}=Be(),{initUpdateEmail:S$1}=l(),{navigate:x,setModalData:A,currentScreen:C}=u$1(),{enabled:I,token:M}=Gr(),P=We(),T=r(o)&&(P.disablePlusEmails&&o.includes("+")?(f||g("Please enter a valid email address without a '+'."),false):(f&&g(""),true)),q=w||!T,L=()=>{q||(!I||M||b$1?(async e=>{if(!E?.email)throw Error("User is required to have an email address to update it.");k(true);try{await S$1({oldAddress:E.email.address,newAddress:o,captchaToken:e}),x("AwaitingPasswordlessCodeScreen");}catch(e){A({errorModalData:{error:e,previousScreen:C||"LandingScreen"}}),x("ErrorScreen");}k(false);})(M):(A({captchaModalData:{callback:e=>{if(!E?.email)throw Error("User is required to have an email address to update it.");return S$1({oldAddress:E.email.address,newAddress:o,captchaToken:e})},userIntentRequired:false,onSuccessNavigateTo:"AwaitingPasswordlessCodeScreen",onErrorNavigateTo:"ErrorScreen"}}),x("CaptchaScreen")));};return u(S,{children:[/*#__PURE__*/u(t,{children:[f&&/*#__PURE__*/u(e$1,{style:{marginTop:"0.25rem",textAlign:"left"},children:f}),/*#__PURE__*/u(i,{$error:!!f,children:[/*#__PURE__*/u(W,{children:/*#__PURE__*/u(Mail,{})}),/*#__PURE__*/u("input",{id:"email-input",type:"email",placeholder:"your@email.com",onChange:e=>i$1(e.target.value),onKeyUp:e=>{"Enter"===e.key&&L();},value:o,autoComplete:"email"})]})]}),/*#__PURE__*/u(b,{loadingText:null,loading:w,disabled:q,onClick:L,style:{width:"100%"},children:"Submit"})]})},w=({title:e$1="Update your email",subtitle:r="Add the email address you'd like to use going forward. We'll send you a confirmation code"})=>/*#__PURE__*/u(n,{title:e$1,subtitle:r,icon:ForwardRef,watermark:true,children:/*#__PURE__*/u(e,{children:/*#__PURE__*/u(g,{})})}),k={component:()=>/*#__PURE__*/u(w,{})};

export { k as UpdateEmailScreen, w as UpdateEmailScreenView, k as default };
