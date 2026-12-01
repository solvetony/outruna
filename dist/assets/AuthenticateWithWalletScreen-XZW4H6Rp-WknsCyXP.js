import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-CM5ZxgKS.js';
import { G } from './ConnectWalletView-BLywHxyt-BEuY73eq.js';
import './QrCode-cA9rnMIN-B8Fi97lN.js';
import './ModalFooter-BldNwiHO-gg0nYtUJ.js';
import './CopyableText-CQapvaMr-CYVcTsuy.js';
import './check-Db3s7ERM.js';
import './createLucideIcon-N9aXxTZc.js';
import './copy-BaS946ej.js';
import './Link-BdDilT2T-B35v1x2N.js';
import './EmailInputForm-Cqo1mda8-DwJ04ald.js';
import './ErrorMessage-D8VaAP5m-DMlJOmDK.js';
import './useI18n-DJGbXMkU-BQl75-dE.js';
import './WalletCards-DH1rqayz-DFbX4Orc.js';
import './styles-DVyDvTdj-C1Lq1XJ5.js';
import './Screen-Dtn4lspb-BeGRBPP0.js';
import './index-CWARkn2w-CdGVjzFP.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
