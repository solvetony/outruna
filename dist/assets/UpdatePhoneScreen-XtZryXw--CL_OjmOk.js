import { u, N as Be, l, d, a as u$1 } from './index-Dh4ts_wE.js';
import { F as ForwardRef } from './PhoneIcon-CLSdYY4U.js';
import { y } from './ConnectPhoneForm-CSL588et-DcC9OGNc.js';
import { n } from './ScreenLayout-XFsWudNK-BAqkRSGz.js';
import './ModalFooter-BldNwiHO-CuLk3ZMg.js';
import './Chip-CZKIKt9K-BiBJimel.js';
import './LoadingSkeleton-BMsgO5PV-70fVqBlP.js';
import './Screen-Dtn4lspb-CGyQE6LL.js';
import './index-CWARkn2w-Dn5iGm8S.js';

const s=({title:i="Update your phone number",subtitle:n$1="Add the phone number you'd like to use going forward. We'll send you a confirmation code",onSubmit:m,isSubmitting:s=false})=>{let[p,c]=d(null);return u$1(n,{title:i,subtitle:n$1,icon:ForwardRef,primaryCta:{label:s?"Submitting":"Update",onClick:async()=>{p?.qualifiedPhoneNumber&&await m(p);},disabled:!p?.isValid||s},watermark:true,children:/*#__PURE__*/u$1(y,{onChange:e=>{c(e);},onSubmit:async()=>{},noIncludeSubmitButton:true,hideRecent:true})})},p={component:()=>{let{currentScreen:o,data:t,navigate:a,setModalData:p}=u(),{user:c}=Be(),{initUpdatePhone:l$1}=l(),[u$2,d$1]=d(false);return u$1(s,{onSubmit:async e=>{d$1(true);try{if(!c?.phone?.number)throw Error("User is required to have an phone number to update it.");await l$1(c?.phone?.number,e.qualifiedPhoneNumber),a("AwaitingPasswordlessCodeScreen");}catch(e){p({errorModalData:{error:e,previousScreen:t?.errorModalData?.previousScreen||o||"LinkPhoneScreen"}}),a("ErrorScreen");}finally{d$1(false);}},isSubmitting:u$2})}};

export { p as UpdatePhoneScreen, s as UpdatePhoneScreenView, p as default };
