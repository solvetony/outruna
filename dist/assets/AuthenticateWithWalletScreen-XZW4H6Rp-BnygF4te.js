import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-bFDc2j5Y.js';
import { G } from './ConnectWalletView-BLywHxyt-BFY6gcLw.js';
import './QrCode-cA9rnMIN-V0bHg_NI.js';
import './ModalFooter-BldNwiHO-CFvlP0hF.js';
import './CopyableText-CQapvaMr-6BH8dGLC.js';
import './check-BGNHpjlr.js';
import './createLucideIcon-kbbSCuog.js';
import './copy-B7-2JWnt.js';
import './Link-BdDilT2T-DYCVEWgc.js';
import './EmailInputForm-Cqo1mda8-BN9ehytO.js';
import './ErrorMessage-D8VaAP5m-C8YuH0Hh.js';
import './useI18n-DJGbXMkU-BRoDE1ti.js';
import './WalletCards-DH1rqayz-DHYOQXio.js';
import './styles-DVyDvTdj-CuE5h1Yr.js';
import './Screen-Dtn4lspb-zTlBS9rH.js';
import './index-CWARkn2w-BwW3ZxhN.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
