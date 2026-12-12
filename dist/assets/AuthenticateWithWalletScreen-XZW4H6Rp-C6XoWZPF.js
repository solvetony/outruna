import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-ClQ_Cg2G.js';
import { G } from './ConnectWalletView-BLywHxyt-B9IzUhtb.js';
import './QrCode-cA9rnMIN-DV2QV4pH.js';
import './ModalFooter-BldNwiHO-tSvdii2z.js';
import './CopyableText-CQapvaMr-DpNmEfND.js';
import './check-xjeX3L34.js';
import './createLucideIcon-D_Zje423.js';
import './copy-HACFV7So.js';
import './Link-BdDilT2T-BZDp8tzN.js';
import './EmailInputForm-Cqo1mda8-BhxBz0O9.js';
import './ErrorMessage-D8VaAP5m-T6Avy8RT.js';
import './useI18n-DJGbXMkU-B-05CGeX.js';
import './WalletCards-DH1rqayz-B2KSod7Q.js';
import './styles-DVyDvTdj-FT4alRgk.js';
import './Screen-Dtn4lspb-DwH0wk_Y.js';
import './index-CWARkn2w-wXsnFLlP.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
