import { u, W as We, l, d, a as u$1 } from './index-bFDc2j5Y.js';
import { F as ForwardRef } from './PhoneIcon-BEibusgM.js';
import { y } from './ConnectPhoneForm-CSL588et-BMyQXVS-.js';
import { n } from './ScreenLayout-XFsWudNK-b5ibXESj.js';
import './ModalFooter-BldNwiHO-CFvlP0hF.js';
import './Chip-CZKIKt9K-TjZo7-rz.js';
import './LoadingSkeleton-BMsgO5PV-C8AQkpHJ.js';
import './Screen-Dtn4lspb-zTlBS9rH.js';
import './index-CWARkn2w-BwW3ZxhN.js';

const s=({title:i="Connect your phone",subtitle:m="Add your number to your account",onSubmit:n$1,isSubmitting:s=false})=>{let[c,p]=d(null),u=async()=>{c?.qualifiedPhoneNumber&&await n$1(c);};return u$1(n,{title:i,subtitle:m,icon:ForwardRef,primaryCta:{label:s?"Submitting":"Submit",onClick:u,disabled:!c?.isValid||s},watermark:true,children:/*#__PURE__*/u$1(y,{onChange:t=>{p(t);},onSubmit:u,noIncludeSubmitButton:true,hideRecent:true})})},c={component:()=>{let{currentScreen:o,data:e,navigate:a,setModalData:c}=u(),p=We(),{initLoginWithSms:u$2}=l(),[l$1,d$1]=d(false);return u$1(s,{subtitle:`Add your number to your ${p?.name} account`,onSubmit:async t=>{d$1(true);try{await u$2({phoneNumber:t.qualifiedPhoneNumber,withPrivyUi:!0}),a("AwaitingPasswordlessCodeScreen");}catch(t){c({errorModalData:{error:t,previousScreen:e?.errorModalData?.previousScreen||o||"LinkPhoneScreen"}}),a("ErrorScreen");}finally{d$1(false);}},isSubmitting:l$1})}};

export { c as LinkPhoneScreen, s as LinkPhoneScreenView, c as default };
