import { u, A, a as u$1, S } from './index-DEcrhgvi.js';
import { u as u$2, h } from './ModalFooter-BldNwiHO-Bp-SvOqk.js';
import { a } from './Layouts-BMRfo5hw-CUp4dnfv.js';
import { t } from './FundWalletMethodHeader-CBdY084Z-DeyjBVQE.js';
import { n as n$1 } from './index-CWARkn2w-Dd2dYyyL.js';
import { e } from './Title-BnzYV3Is-LclooxsU.js';
import { c } from './useGetTokenPrice-Ufl46eND-eb9fON3L.js';
import { n } from './ethers-DNxEwCFm-Df4-wPrV.js';
import { a as a$1, p, d, c as c$1, l } from './styles-C4IROdYt-CMYoeY2w.js';
import './useGetSolPrice-x7gfUIHJ-DN_mRwPT.js';
import './LinkPasskeyScreen-BjrBgk8F-CCIRo-id.js';
import './TodoList-DnyULl18-0BkevcXq.js';
import './x-qpM29rm4.js';
import './createLucideIcon-BsmS0AzE.js';
import './check-DnCj62Iw.js';
import './ScreenLayout-XFsWudNK-Cg0T4jjx.js';
import './Screen-Dtn4lspb-Cr4IljgZ.js';
import './circle-check-big-uJor7YH_.js';
import './fingerprint-pattern-CXopAYUS.js';

const y={component:()=>{let{data:y,setModalData:v}=u(),C=y?.funding,k="solana"===C.chainType,x=A(null),{tokenPrice:D}=c(k?"solana":C.chain.id),S$1=k?void 0:C,F=!(!S$1?.erc20Address||S$1?.erc20ContractInfo),T=k?C.isUSDC?"USDC":"SOL":C.erc20Address?C.erc20ContractInfo?.symbol:C.chain.nativeCurrency.symbol||"ETH",b=parseFloat(C.amount),I=!isNaN(b)&&b>0,L=D?n(C.amount,D):void 0;return u$1(S,{children:[/*#__PURE__*/u$1(t,{}),/*#__PURE__*/u$1(e,{children:"Confirm or edit amount"}),/*#__PURE__*/u$1(a,{style:{marginTop:"32px"},children:[/*#__PURE__*/u$1(a$1,{children:F?/*#__PURE__*/u$1(n$1,{size:"50px"}):/*#__PURE__*/u$1(S,{children:[/*#__PURE__*/u$1(p,{onClick:()=>x.current?.focus(),children:[/*#__PURE__*/u$1(d,{ref:x,value:C.amount,onChange:o=>{let r=o.target.value;/^[0-9.]*$/.test(r)&&r.split(".").length-1<=1&&v({...y,funding:{...C,amount:r},solanaFundingData:y?.solanaFundingData?{...y.solanaFundingData,amount:r}:void 0});}}),/*#__PURE__*/u$1(c$1,{children:T})]}),!S$1?.erc20Address&&!(k&&C.isUSDC)&&/*#__PURE__*/u$1(l,{children:L&&I?`${L} USD`:""})]})}),/*#__PURE__*/u$1(u$2,{style:{marginTop:"1rem"},disabled:!I,onClick:C.onContinueWithExternalWallet,children:"Continue"})]}),/*#__PURE__*/u$1(h,{})]})}};

export { y as FundingAmountEditScreen, y as default };
