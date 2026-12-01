import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-8TW6E1v3.js';
import { G } from './ConnectWalletView-BLywHxyt-DstkwJTx.js';
import './QrCode-cA9rnMIN-DoxeHbUY.js';
import './ModalFooter-BldNwiHO-Dz7OQEKI.js';
import './CopyableText-CQapvaMr-DORXGOhO.js';
import './check-6hWXMYFL.js';
import './createLucideIcon-B5vbGF8e.js';
import './copy-DXxV3CZr.js';
import './Link-BdDilT2T-DyvqrdIv.js';
import './EmailInputForm-Cqo1mda8-BSLAPnX7.js';
import './ErrorMessage-D8VaAP5m-DzrS4KCR.js';
import './useI18n-DJGbXMkU-q753s9-V.js';
import './WalletCards-DH1rqayz-B39Z7tSk.js';
import './styles-DVyDvTdj-BaCIIUv6.js';
import './Screen-Dtn4lspb-CTqCLqaL.js';
import './index-CWARkn2w-BC_Ool2C.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
