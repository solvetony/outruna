import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-ErkifAAg.js';
import { G } from './ConnectWalletView-BLywHxyt-gvtDQk8v.js';
import './QrCode-cA9rnMIN-D2Qd85X1.js';
import './ModalFooter-BldNwiHO-lCzcT93B.js';
import './CopyableText-CQapvaMr-CxkSWB-R.js';
import './check-DH6iRJdb.js';
import './createLucideIcon-TI65jBaZ.js';
import './copy-CsuGVWW0.js';
import './Link-BdDilT2T-y-H1B_WS.js';
import './EmailInputForm-Cqo1mda8-ChXQ7Z6o.js';
import './ErrorMessage-D8VaAP5m-C-SSY1yI.js';
import './useI18n-DJGbXMkU-BpPKl6UM.js';
import './WalletCards-DH1rqayz-Dd3GBknV.js';
import './styles-DVyDvTdj-X0Vb2VbA.js';
import './Screen-Dtn4lspb-SltiAPIq.js';
import './index-CWARkn2w-C4PFAALx.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
