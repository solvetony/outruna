import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-B_HirqZI.js';
import { G } from './ConnectWalletView-BLywHxyt-DTIlJiij.js';
import './QrCode-cA9rnMIN-cuBYcWcA.js';
import './ModalFooter-BldNwiHO-C2hxLMrA.js';
import './CopyableText-CQapvaMr-BryDkBPY.js';
import './check-DcDLuF9O.js';
import './createLucideIcon-CuAs33ON.js';
import './copy-CQWlhLmy.js';
import './Link-BdDilT2T-dNIxsEhE.js';
import './EmailInputForm-Cqo1mda8-cpVG0r3J.js';
import './ErrorMessage-D8VaAP5m-DHAs4XvQ.js';
import './useI18n-DJGbXMkU-C5jY9CXb.js';
import './WalletCards-DH1rqayz-CCJk4L1F.js';
import './styles-DVyDvTdj-CUiBDwKX.js';
import './Screen-Dtn4lspb-Bjy5ixUQ.js';
import './index-CWARkn2w-Q2tLEVtX.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
