import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-DA5nTOhS.js';
import { G } from './ConnectWalletView-BLywHxyt-Bc3bPGvp.js';
import './QrCode-cA9rnMIN-DNAvKqsn.js';
import './ModalFooter-BldNwiHO-BryntJdC.js';
import './CopyableText-CQapvaMr-Dg8CZD77.js';
import './check-Bymt1z2I.js';
import './createLucideIcon-vuJ7OMaV.js';
import './copy-Cj7YUPGR.js';
import './Link-BdDilT2T-CX-i0Q_x.js';
import './EmailInputForm-Cqo1mda8-CofX33DD.js';
import './ErrorMessage-D8VaAP5m-B8smsOSF.js';
import './useI18n-DJGbXMkU-BTHMeWRL.js';
import './WalletCards-DH1rqayz-PmmrimUS.js';
import './styles-DVyDvTdj-DUd7YuM7.js';
import './Screen-Dtn4lspb-CekZjMNh.js';
import './index-CWARkn2w-DKEtrc66.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
