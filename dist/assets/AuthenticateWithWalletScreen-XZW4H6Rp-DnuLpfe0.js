import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-F32HrJLe.js';
import { G } from './ConnectWalletView-BLywHxyt-D92Uow_2.js';
import './QrCode-cA9rnMIN-B7DMimW6.js';
import './ModalFooter-BldNwiHO-C6RPkjkn.js';
import './CopyableText-CQapvaMr-DPwrCB05.js';
import './check-BP5-AI2L.js';
import './createLucideIcon-BwtSwuPp.js';
import './copy-B2CfE6aw.js';
import './Link-BdDilT2T-Bd64k6dc.js';
import './EmailInputForm-Cqo1mda8-DOUDeWXE.js';
import './ErrorMessage-D8VaAP5m-D-1ZXW0e.js';
import './useI18n-DJGbXMkU-BsfuAlIq.js';
import './WalletCards-DH1rqayz-q7Y4i_En.js';
import './styles-DVyDvTdj-Sd3DJaDr.js';
import './Screen-Dtn4lspb-CpIcXkLH.js';
import './index-CWARkn2w-CTmWdsMD.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
