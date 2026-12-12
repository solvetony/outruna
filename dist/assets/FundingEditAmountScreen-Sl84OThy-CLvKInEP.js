import { u, A, a as u$1, S } from './index-BDPO-n8m.js';
import { u as u$2, h } from './ModalFooter-BldNwiHO-RU3-hSc5.js';
import { a } from './Layouts-BMRfo5hw-CqkN7vH4.js';
import { t } from './FundWalletMethodHeader-CBdY084Z-DXj_6af4.js';
import { n as n$1 } from './index-CWARkn2w-BPXJP7IH.js';
import { e } from './Title-BnzYV3Is-DW8_4lG4.js';
import { c } from './useGetTokenPrice-Ufl46eND-BmVb5anb.js';
import { n } from './ethers-DNxEwCFm-iFH0Qc1a.js';
import { a as a$1, p, d, c as c$1, l } from './styles-C4IROdYt-K6SQNUcR.js';
import './useGetSolPrice-x7gfUIHJ-CgJgxhRz.js';
import './LinkPasskeyScreen-BjrBgk8F-Dddbztml.js';
import './TodoList-DnyULl18-CR8W1zAx.js';
import './x-BDc2jut5.js';
import './createLucideIcon-CxPANRl-.js';
import './check-CprL-F2i.js';
import './ScreenLayout-XFsWudNK-DyIHpMgY.js';
import './Screen-Dtn4lspb-C9EO3h9i.js';
import './circle-check-big-BRXpy4yO.js';
import './fingerprint-pattern-ugZxy0mM.js';

const y={component:()=>{let{data:y,setModalData:v}=u(),C=y?.funding,k="solana"===C.chainType,x=A(null),{tokenPrice:D}=c(k?"solana":C.chain.id),S$1=k?void 0:C,F=!(!S$1?.erc20Address||S$1?.erc20ContractInfo),T=k?C.isUSDC?"USDC":"SOL":C.erc20Address?C.erc20ContractInfo?.symbol:C.chain.nativeCurrency.symbol||"ETH",b=parseFloat(C.amount),I=!isNaN(b)&&b>0,L=D?n(C.amount,D):void 0;return u$1(S,{children:[/*#__PURE__*/u$1(t,{}),/*#__PURE__*/u$1(e,{children:"Confirm or edit amount"}),/*#__PURE__*/u$1(a,{style:{marginTop:"32px"},children:[/*#__PURE__*/u$1(a$1,{children:F?/*#__PURE__*/u$1(n$1,{size:"50px"}):/*#__PURE__*/u$1(S,{children:[/*#__PURE__*/u$1(p,{onClick:()=>x.current?.focus(),children:[/*#__PURE__*/u$1(d,{ref:x,value:C.amount,onChange:o=>{let r=o.target.value;/^[0-9.]*$/.test(r)&&r.split(".").length-1<=1&&v({...y,funding:{...C,amount:r},solanaFundingData:y?.solanaFundingData?{...y.solanaFundingData,amount:r}:void 0});}}),/*#__PURE__*/u$1(c$1,{children:T})]}),!S$1?.erc20Address&&!(k&&C.isUSDC)&&/*#__PURE__*/u$1(l,{children:L&&I?`${L} USD`:""})]})}),/*#__PURE__*/u$1(u$2,{style:{marginTop:"1rem"},disabled:!I,onClick:C.onContinueWithExternalWallet,children:"Continue"})]}),/*#__PURE__*/u$1(h,{})]})}};

export { y as FundingAmountEditScreen, y as default };
