import { l, u, a as u$1 } from './index-6kbRxZLp.js';
import { n as n$1 } from './ScreenLayout-XFsWudNK-D_IM08tF.js';
import { C as CircleX } from './circle-x-CsBY8y_e.js';
import './ModalFooter-BldNwiHO-B_kXKXqf.js';
import './Screen-Dtn4lspb-CrNueqyO.js';
import './index-CWARkn2w-DiLRv-K3.js';
import './createLucideIcon-qzvEujqK.js';

const a=({title:r="Could not connect with wallet",subtitle:e="Please check that Phantom multichain is enabled and try again.",primaryCtaText:a="Try again",secondaryCtaText:n="Cancel",onTryAgain:c,onCancel:m})=>/*#__PURE__*/u$1(n$1,{title:r,subtitle:e,icon:CircleX,iconVariant:"error",primaryCta:{label:a,onClick:c},secondaryCta:{label:n,onClick:m},watermark:true}),n={component:()=>{let{closePrivyModal:t}=l(),{navigate:i}=u();return u$1(a,{onTryAgain:()=>{i("LandingScreen");},onCancel:async()=>{await t();}})}};

export { n as LoginFailedScreen, a as LoginFailedScreenView, n as default };
