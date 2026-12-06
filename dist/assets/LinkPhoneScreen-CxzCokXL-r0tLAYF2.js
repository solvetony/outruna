import { u, W as We, l, d, a as u$1 } from './index-BK2O8nhS.js';
import { F as ForwardRef } from './PhoneIcon-B19eB6WO.js';
import { y } from './ConnectPhoneForm-CSL588et-BT8c7QL5.js';
import { n } from './ScreenLayout-XFsWudNK-BgsJ5b7b.js';
import './ModalFooter-BldNwiHO-DCuCUOJ-.js';
import './Chip-CZKIKt9K-BY0l1WLr.js';
import './LoadingSkeleton-BMsgO5PV-Bl6oQryy.js';
import './Screen-Dtn4lspb-iKDr0kBj.js';
import './index-CWARkn2w-BTSXFxDP.js';

const s=({title:i="Connect your phone",subtitle:m="Add your number to your account",onSubmit:n$1,isSubmitting:s=false})=>{let[c,p]=d(null),u=async()=>{c?.qualifiedPhoneNumber&&await n$1(c);};return u$1(n,{title:i,subtitle:m,icon:ForwardRef,primaryCta:{label:s?"Submitting":"Submit",onClick:u,disabled:!c?.isValid||s},watermark:true,children:/*#__PURE__*/u$1(y,{onChange:t=>{p(t);},onSubmit:u,noIncludeSubmitButton:true,hideRecent:true})})},c={component:()=>{let{currentScreen:o,data:e,navigate:a,setModalData:c}=u(),p=We(),{initLoginWithSms:u$2}=l(),[l$1,d$1]=d(false);return u$1(s,{subtitle:`Add your number to your ${p?.name} account`,onSubmit:async t=>{d$1(true);try{await u$2({phoneNumber:t.qualifiedPhoneNumber,withPrivyUi:!0}),a("AwaitingPasswordlessCodeScreen");}catch(t){c({errorModalData:{error:t,previousScreen:e?.errorModalData?.previousScreen||o||"LinkPhoneScreen"}}),a("ErrorScreen");}finally{d$1(false);}},isSubmitting:l$1})}};

export { c as LinkPhoneScreen, s as LinkPhoneScreenView, c as default };
