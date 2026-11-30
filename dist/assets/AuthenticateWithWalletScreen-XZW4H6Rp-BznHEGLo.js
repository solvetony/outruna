import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-6kbRxZLp.js';
import { G } from './ConnectWalletView-BLywHxyt-CJSAjb4A.js';
import './QrCode-cA9rnMIN-CS-pHXPu.js';
import './ModalFooter-BldNwiHO-B_kXKXqf.js';
import './CopyableText-CQapvaMr-DGW3SNTz.js';
import './check-CDw1Dx3-.js';
import './createLucideIcon-qzvEujqK.js';
import './copy-CG9NFavV.js';
import './Link-BdDilT2T-CSdBn5Dv.js';
import './EmailInputForm-Cqo1mda8-h5Mo-mPn.js';
import './ErrorMessage-D8VaAP5m-B-Zk0edg.js';
import './useI18n-DJGbXMkU-BGQ_QUkh.js';
import './WalletCards-DH1rqayz-wWABh1jA.js';
import './styles-DVyDvTdj-_EtEqQw_.js';
import './Screen-Dtn4lspb-CrNueqyO.js';
import './index-CWARkn2w-DiLRv-K3.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
