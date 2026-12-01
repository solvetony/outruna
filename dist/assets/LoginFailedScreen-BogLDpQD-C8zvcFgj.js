import { l, u, a as u$1 } from './index-BCUExil_.js';
import { n as n$1 } from './ScreenLayout-XFsWudNK-Cnli8xvI.js';
import { C as CircleX } from './circle-x-Bwp1324b.js';
import './ModalFooter-BldNwiHO-DADovvBn.js';
import './Screen-Dtn4lspb-BQ6l2AA1.js';
import './index-CWARkn2w-CYj5ok_e.js';
import './createLucideIcon-DcJG6XcF.js';

const a=({title:r="Could not connect with wallet",subtitle:e="Please check that Phantom multichain is enabled and try again.",primaryCtaText:a="Try again",secondaryCtaText:n="Cancel",onTryAgain:c,onCancel:m})=>/*#__PURE__*/u$1(n$1,{title:r,subtitle:e,icon:CircleX,iconVariant:"error",primaryCta:{label:a,onClick:c},secondaryCta:{label:n,onClick:m},watermark:true}),n={component:()=>{let{closePrivyModal:t}=l(),{navigate:i}=u();return u$1(a,{onTryAgain:()=>{i("LandingScreen");},onCancel:async()=>{await t();}})}};

export { n as LoginFailedScreen, a as LoginFailedScreenView, n as default };
