import { u, N as Be, l, d, a as u$1 } from './index-CIuPQOOp.js';
import { F as ForwardRef } from './PhoneIcon-C-b9Cl_z.js';
import { y } from './ConnectPhoneForm-CSL588et-CrCR3EhC.js';
import { n } from './ScreenLayout-XFsWudNK-BDIq9gUW.js';
import './ModalFooter-BldNwiHO-BzMCw2tc.js';
import './Chip-CZKIKt9K-CPHpRa5f.js';
import './LoadingSkeleton-BMsgO5PV-vDQGcam5.js';
import './Screen-Dtn4lspb-DWI3eoNp.js';
import './index-CWARkn2w-BZ1Vh3ev.js';

const s=({title:i="Update your phone number",subtitle:n$1="Add the phone number you'd like to use going forward. We'll send you a confirmation code",onSubmit:m,isSubmitting:s=false})=>{let[p,c]=d(null);return u$1(n,{title:i,subtitle:n$1,icon:ForwardRef,primaryCta:{label:s?"Submitting":"Update",onClick:async()=>{p?.qualifiedPhoneNumber&&await m(p);},disabled:!p?.isValid||s},watermark:true,children:/*#__PURE__*/u$1(y,{onChange:e=>{c(e);},onSubmit:async()=>{},noIncludeSubmitButton:true,hideRecent:true})})},p={component:()=>{let{currentScreen:o,data:t,navigate:a,setModalData:p}=u(),{user:c}=Be(),{initUpdatePhone:l$1}=l(),[u$2,d$1]=d(false);return u$1(s,{onSubmit:async e=>{d$1(true);try{if(!c?.phone?.number)throw Error("User is required to have an phone number to update it.");await l$1(c?.phone?.number,e.qualifiedPhoneNumber),a("AwaitingPasswordlessCodeScreen");}catch(e){p({errorModalData:{error:e,previousScreen:t?.errorModalData?.previousScreen||o||"LinkPhoneScreen"}}),a("ErrorScreen");}finally{d$1(false);}},isSubmitting:u$2})}};

export { p as UpdatePhoneScreen, s as UpdatePhoneScreenView, p as default };
